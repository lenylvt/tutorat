import { and, eq, gte, isNull, lte, ne, or } from "drizzle-orm";

import { addDays } from "../../../shared/calendar/iso-date";
import { parisDate } from "../../../shared/calendar/paris-time";
import { lessons } from "../../../shared/db/schema";
import { GROUP_HORIZON_DAYS } from "../../../shared/calendar/schedule-clash";
import type { Db } from "../../lib/db";

/**
 * The tutor's scheduled lessons over the generation horizon, the group's own left out: what a
 * group's schedule must not land on.
 */
export async function tutorBusyLessons(db: Db, tutorId: string, groupId: string | null) {
  const today = parisDate(new Date());

  return db
    .select({
      date: lessons.date,
      periodNumber: lessons.periodNumber,
      periodCount: lessons.periodCount,
    })
    .from(lessons)
    .where(
      and(
        eq(lessons.tutorId, tutorId),
        eq(lessons.status, "scheduled"),
        gte(lessons.date, today),
        lte(lessons.date, addDays(today, GROUP_HORIZON_DAYS)),
        groupId === null ? undefined : or(isNull(lessons.groupId), ne(lessons.groupId, groupId)),
      ),
    );
}
