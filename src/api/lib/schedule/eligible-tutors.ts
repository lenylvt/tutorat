import { and, eq, exists, gte, inArray, isNull, or } from "drizzle-orm";

import { parisDate } from "../../../shared/calendar/paris-time";
import { TUTORING_ROLES } from "../../../shared/db/column-values";
import { suspensions, tutorChapters, userRoles, users } from "../../../shared/db/schema";
import type { Db } from "../db";
import { inList } from "../in-list";

/** Active, unsuspended tutors and teachers who declared the chapter. */
export async function eligibleTutors(db: Db, chapterId: string) {
  const rows = await db
    .select({ id: users.id, name: users.name })
    .from(tutorChapters)
    .innerJoin(users, eq(users.id, tutorChapters.tutorId))
    .where(
      and(
        eq(tutorChapters.chapterId, chapterId),
        eq(users.tutorStatus, "active"),
        // exists, not a join: a person holding both roles would come back twice.
        exists(
          db
            .select({ userId: userRoles.userId })
            .from(userRoles)
            .where(and(eq(userRoles.userId, users.id), inArray(userRoles.role, TUTORING_ROLES))),
        ),
      ),
    );

  if (rows.length === 0) {
    return [];
  }

  const suspended = await db
    .select({ userId: suspensions.userId })
    .from(suspensions)
    .where(
      and(
        inList(
          suspensions.userId,
          rows.map((row) => row.id),
        ),
        isNull(suspensions.liftedAt),
        or(isNull(suspensions.endsOn), gte(suspensions.endsOn, parisDate(new Date()))),
      ),
    );

  const suspendedIds = new Set(suspended.map((row) => row.userId));

  return rows.filter((row) => !suspendedIds.has(row.id));
}
