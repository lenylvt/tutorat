import { and, count, eq, lte, ne, sql } from "drizzle-orm";

import { parisDate } from "../../../shared/calendar/paris-time";
import {
  chapters,
  classes,
  lessonStudents,
  lessons,
  tutorChapters,
  userRoles,
  users,
} from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { inList } from "../../lib/in-list";
import { eligibleTutors } from "../../lib/schedule/eligible-tutors";

// Who they are, how much they have taught, and what else they offer in the subject: enough to
// choose someone by more than a name.
async function loadProfiles(db: Db, tutorIds: Array<string>, chapterId: string) {
  const today = parisDate(new Date());

  const people = await db
    .select({ id: users.id, level: users.level, classCode: classes.code })
    .from(users)
    .leftJoin(classes, eq(classes.id, users.classId))
    .where(inList(users.id, tutorIds));

  const teachers = await db
    .select({ userId: userRoles.userId })
    .from(userRoles)
    .where(and(inList(userRoles.userId, tutorIds), eq(userRoles.role, "teacher")));

  const given = await db
    .select({ tutorId: lessons.tutorId, total: count() })
    .from(lessons)
    .where(
      and(
        inList(lessons.tutorId, tutorIds),
        eq(lessons.status, "scheduled"),
        lte(lessons.date, today),
      ),
    )
    .groupBy(lessons.tutorId);

  const [chapter] = await db
    .select({ subjectId: chapters.subjectId, level: chapters.level })
    .from(chapters)
    .where(eq(chapters.id, chapterId));

  const alsoOffered = chapter
    ? await db
        .select({ tutorId: tutorChapters.tutorId, title: chapters.title })
        .from(tutorChapters)
        .innerJoin(chapters, eq(chapters.id, tutorChapters.chapterId))
        .where(
          and(
            inList(tutorChapters.tutorId, tutorIds),
            eq(chapters.subjectId, chapter.subjectId),
            eq(chapters.level, chapter.level),
            eq(chapters.active, true),
            ne(chapters.id, chapterId),
          ),
        )
        .orderBy(chapters.position)
    : [];

  return (tutorId: string) => {
    const person = people.find((row) => row.id === tutorId);

    return {
      level: person?.level ?? null,
      classCode: person?.classCode ?? null,
      isTeacher: teachers.some((row) => row.userId === tutorId),
      lessonCount: given.find((row) => row.tutorId === tutorId)?.total ?? 0,
      otherChapters: alsoOffered.filter((row) => row.tutorId === tutorId).map((row) => row.title),
    };
  };
}

/**
 * The tutors a student may ask by name on a chapter, each with a short profile. The one who last
 * helped them on it comes first, then those they already had a lesson with, then the others by name.
 */
export async function tutorsForStudent(db: Db, studentId: string, chapterId: string) {
  const tutors = (await eligibleTutors(db, chapterId)).filter((tutor) => tutor.id !== studentId);

  if (tutors.length === 0) {
    return [];
  }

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

  const profileOf = await loadProfiles(
    db,
    tutors.map((tutor) => tutor.id),
    chapterId,
  );

  return tutors
    .map((tutor) => {
      const together = met.find((row) => row.tutorId === tutor.id);

      return {
        ...tutor,
        ...profileOf(tutor.id),
        hasMet: together !== undefined,
        helpedOn: together?.helpedOn ?? null,
      };
    })
    .toSorted(
      (a, b) =>
        (b.helpedOn ?? "").localeCompare(a.helpedOn ?? "") ||
        Number(b.hasMet) - Number(a.hasMet) ||
        a.name.localeCompare(b.name, "fr"),
    );
}
