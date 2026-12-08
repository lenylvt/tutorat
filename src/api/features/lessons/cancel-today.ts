import { and, eq } from "drizzle-orm";

import { parisDate } from "../../../shared/calendar/paris-time";
import { lessons } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";
import type { Viewer } from "../../lib/viewer";
import { inEu } from "../../lib/in-eu";

/**
 * "Je ne peux pas assurer aujourd’hui": every lesson this tutor still has today, the one under
 * way included, cancelled as if one by one, so students hear of each and requests go back out.
 * Returns how many were cancelled.
 */
export async function cancelTodaysLessons(env: Env, db: Db, viewer: Viewer, note: string) {
  const now = new Date();

  const calendar = await loadSchoolCalendar(db);

  const today = await db
    .select({
      id: lessons.id,
      date: lessons.date,
      periodNumber: lessons.periodNumber,
      periodCount: lessons.periodCount,
    })
    .from(lessons)
    .where(
      and(
        eq(lessons.tutorId, viewer.id),
        eq(lessons.date, parisDate(now)),
        eq(lessons.status, "scheduled"),
      ),
    );

  const remaining = today.filter((lesson) => {
    const times = calendar.timesOf(lesson, lesson.periodCount);

    return times === null || times.endsAt > now;
  });

  // The desk takes them one at a time anyway, so no booking slips in between.
  const desk = inEu(env.BOOKING).getByName("school");

  const outcomes = await Promise.all(
    remaining.map(async (lesson) => desk.cancelLesson(viewer, lesson.id, note)),
  );

  return outcomes.filter((outcome) => outcome.isDone).length;
}
