import { and, eq, gte, lte } from "drizzle-orm";

import { parisDate } from "../../../shared/calendar/paris-time";
import { lessonStudents, lessons } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { inList } from "../../lib/in-list";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";

/**
 * What a tutor has given this school year: lessons that ended with at least one student still
 * on them, their length on the bell schedule, and how many different students they helped.
 */
export async function tutoringSummary(db: Db, tutorId: string) {
  const now = new Date();

  const calendar = await loadSchoolCalendar(db);

  const { year } = calendar;

  if (!year) {
    return { yearLabel: null, minutes: 0, lessonCount: 0, studentCount: 0 };
  }

  const held = await db
    .select({
      id: lessons.id,
      date: lessons.date,
      periodNumber: lessons.periodNumber,
      periodCount: lessons.periodCount,
    })
    .from(lessons)
    .where(
      and(
        eq(lessons.tutorId, tutorId),
        eq(lessons.status, "scheduled"),
        gte(lessons.date, year.startsOn),
        lte(lessons.date, parisDate(now)),
      ),
    );

  const seats =
    held.length === 0
      ? []
      : await db
          .select({ lessonId: lessonStudents.lessonId, studentId: lessonStudents.studentId })
          .from(lessonStudents)
          .where(
            and(
              inList(
                lessonStudents.lessonId,
                held.map((lesson) => lesson.id),
              ),
              eq(lessonStudents.isCancelled, false),
            ),
          );

  const given = held.flatMap((lesson) => {
    const times = calendar.timesOf(lesson, lesson.periodCount);
    const students = seats.filter((seat) => seat.lessonId === lesson.id);

    return times && times.endsAt <= now && students.length > 0
      ? [{ minutes: (times.endsAt.getTime() - times.startsAt.getTime()) / 60_000, students }]
      : [];
  });

  return {
    yearLabel: year.label,
    minutes: Math.round(given.reduce((total, lesson) => total + lesson.minutes, 0)),
    lessonCount: given.length,
    studentCount: new Set(given.flatMap((lesson) => lesson.students.map((seat) => seat.studentId)))
      .size,
  };
}
