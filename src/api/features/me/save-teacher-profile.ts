import { and, eq, inArray } from "drizzle-orm";
import type { z } from "zod";

import { alerts, userRoles, users } from "../../../shared/db/schema";
import type { teacherProfileSchema } from "../../../shared/me";
import type { Db } from "../../lib/db";
import type { Viewer } from "../../lib/viewer";

/**
 * Anyone can say they teach here, so the profile waits for the team, like a tutor's under manual
 * validation; a teacher the team already named keeps their status.
 */
export async function saveTeacherProfile(
  db: Db,
  viewer: Viewer,
  profile: z.infer<typeof teacherProfileSchema>,
) {
  const isNewTeacher = !viewer.roles.includes("teacher");
  const tutorStatus = isNewTeacher ? "pending" : viewer.tutorStatus;

  await db
    .update(users)
    .set({ name: profile.name, level: null, track: null, classId: null, tutorStatus })
    .where(eq(users.id, viewer.id));

  await db
    .delete(userRoles)
    .where(and(eq(userRoles.userId, viewer.id), inArray(userRoles.role, ["student", "tutor"])));

  await db.insert(userRoles).values({ userId: viewer.id, role: "teacher" }).onConflictDoNothing();

  if (isNewTeacher) {
    await db.insert(alerts).values({
      kind: "tutor_pending",
      targetType: "user",
      targetId: viewer.id,
      body: `${profile.name} dit être prof et attend la validation de son profil.`,
    });
  }

  return { tutorStatus };
}
