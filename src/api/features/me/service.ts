import { and, eq, inArray } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { z } from "zod";

import { alerts, classes, userRoles, users } from "../../../shared/db/schema";
import type { schoolProfileSchema } from "../../../shared/me";
import type { Db } from "../../lib/db";
import { getFeatures, getSettings } from "../../lib/settings";
import type { Viewer } from "../../lib/viewer";
import { rolesForLevel } from "./roles-for-level";

type SchoolProfile = z.infer<typeof schoolProfileSchema>;

/** Saves level, class and name, then derives the student and tutor roles from them. */
export async function saveSchoolProfile(db: Db, viewer: Viewer, profile: SchoolProfile) {
  const [schoolClass] = await db.select().from(classes).where(eq(classes.id, profile.classId));

  if (!schoolClass || schoolClass.level !== profile.level) {
    throw new HTTPException(400, { message: "Cette classe ne correspond pas au niveau choisi." });
  }

  const features = await getFeatures(db);

  const settings = await getSettings(db);

  const { isStudent, isTutor } = rolesForLevel(profile.level, features, profile.wantsToTutor);
  const isNewTutor = isTutor && viewer.tutorStatus === "none";

  const tutorStatus = isTutor
    ? isNewTutor
      ? settings.isTutorValidationManual
        ? "pending"
        : "active"
      : viewer.tutorStatus
    : "none";

  await db
    .update(users)
    .set({
      level: profile.level,
      track: schoolClass.track ?? profile.track,
      classId: schoolClass.id,
      name: profile.name,
      personalEmail: profile.personalEmail === "" ? null : profile.personalEmail,
      tutorStatus,
    })
    .where(eq(users.id, viewer.id));

  await db
    .delete(userRoles)
    .where(and(eq(userRoles.userId, viewer.id), inArray(userRoles.role, ["student", "tutor"])));

  const roles: Array<"student" | "tutor"> = [];

  if (isStudent) {
    roles.push("student");
  }

  if (isTutor) {
    roles.push("tutor");
  }

  if (roles.length > 0) {
    await db.insert(userRoles).values(roles.map((role) => ({ userId: viewer.id, role })));
  }

  if (isNewTutor && tutorStatus === "pending") {
    await db.insert(alerts).values({
      kind: "tutor_pending",
      targetType: "user",
      targetId: viewer.id,
      body: `${profile.name} attend la validation de son profil de tuteur.`,
    });
  }

  return { tutorStatus };
}
