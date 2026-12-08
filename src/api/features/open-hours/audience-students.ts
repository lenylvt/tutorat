import { and, eq } from "drizzle-orm";

import { userRoles, users } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { inList } from "../../lib/in-list";
import { isInAudience } from "./is-in-audience";
import type { ResolvedAudience } from "./is-in-audience";

/** The students an Open Hour is shown to, to tell them it exists. */
export async function audienceStudents(db: Db, audience: ResolvedAudience) {
  const students = await db
    .select({ id: users.id, level: users.level, track: users.track, classId: users.classId })
    .from(users)
    .innerJoin(userRoles, and(eq(userRoles.userId, users.id), eq(userRoles.role, "student")))
    .where(audience.levels.length > 0 ? inList(users.level, audience.levels) : undefined);

  return students.filter((student) => isInAudience(student, audience)).map(({ id }) => id);
}
