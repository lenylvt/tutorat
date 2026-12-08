import { and, eq, lte, sql } from "drizzle-orm";

import { parisDate } from "../../../shared/calendar/paris-time";
import { lessonStudents, lessons } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { eligibleTutors } from "../../lib/schedule/eligible-tutors";

/**
 * The tutors a student may ask by name on a chapter. The one who last helped them on it comes
 * first, then those they already had a lesson with, then the others by name.
 */
export async function tutorsForStudent(db: Db, studentId: string, chapterId: string) {
  const tutors = (await eligibleTutors(db, chapterId)).filter((tutor) => tutor.id !== studentId);

  const met = await db
    .select({
      tutorId: lessons.tutorId,
      helpedOn: sql<
        string | null
      >`max(case when ${lessons.chapterId} = ${chapterId} then ${lessons.date} end)`,
    })
    .from(lessonStudents)
    .innerJoin(lessons, eq(lessons.id, lessonStudents.lessonId))
    .where(
      and(
        eq(lessonStudents.studentId, studentId),
        eq(lessonStudents.isCancelled, false),
        eq(lessons.status, "scheduled"),
        lte(lessons.date, parisDate(new Date())),
      ),
    )
    .groupBy(lessons.tutorId);

  return tutors
    .map((tutor) => {
      const together = met.find((row) => row.tutorId === tutor.id);

      return { ...tutor, hasMet: together !== undefined, helpedOn: together?.helpedOn ?? null };
    })
    .toSorted(
      (a, b) =>
        (b.helpedOn ?? "").localeCompare(a.helpedOn ?? "") ||
        Number(b.hasMet) - Number(a.hasMet) ||
        a.name.localeCompare(b.name, "fr"),
    );
}
