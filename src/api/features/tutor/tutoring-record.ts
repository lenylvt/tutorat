import { and, eq, gte, lte } from "drizzle-orm";

import { parisDate } from "../../../shared/calendar/paris-time";
import { OPEN_HOURS_NAME } from "../../../shared/open-hours-name";
import { lessons } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";
import { loadLessonCards } from "../lessons/lesson-cards";

/**
 * What a tutor has given this school year: lessons that ended with at least one student still
 * on them, their length on the bell schedule, and how many different students they helped.
 */
export async function tutoringRecord(db: Db, tutorId: string) {
  const now = new Date();

  const calendar = await loadSchoolCalendar(db);

  const { year } = calendar;

  if (!year) {
    return { yearLabel: null, minutes: 0, lessonCount: 0, studentCount: 0, lessons: [] };
  }

  const held = await db
    .select({ id: lessons.id })
    .from(lessons)
    .where(
      and(
        eq(lessons.tutorId, tutorId),
        eq(lessons.status, "scheduled"),
        gte(lessons.date, year.startsOn),
        lte(lessons.date, parisDate(now)),
      ),
    );

  const cards = await loadLessonCards(
    db,
    calendar,
    held.map((lesson) => lesson.id),
  );

  const given = cards.flatMap((card) => {
    const studentIds = card.students.flatMap((seat) => (seat.isCancelled ? [] : [seat.id]));

    return card.startsAt && card.endsAt && card.endsAt <= now && studentIds.length > 0
      ? [
          {
            id: card.id,
            date: card.date,
            subjectName: card.subjectName,
            topic: card.chapterTitle ?? card.groupName ?? (card.openHour ? OPEN_HOURS_NAME : null),
            minutes: Math.round((card.endsAt.getTime() - card.startsAt.getTime()) / 60_000),
            studentIds,
          },
        ]
      : [];
  });

  return {
    yearLabel: year.label,
    minutes: given.reduce((total, lesson) => total + lesson.minutes, 0),
    lessonCount: given.length,
    studentCount: new Set(given.flatMap((lesson) => lesson.studentIds)).size,
    lessons: given.map(({ studentIds, ...lesson }) => ({
      ...lesson,
      studentCount: studentIds.length,
    })),
  };
}
