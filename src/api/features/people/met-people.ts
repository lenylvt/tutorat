import { eq } from "drizzle-orm";

import { lessonStudents, lessons } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";

/** Everyone the person had a lesson with: their tutors, and the pupils they tutored. */
export async function metPeopleIds(db: Db, userId: string) {
  const tutors = await db
    .selectDistinct({ id: lessons.tutorId })
    .from(lessonStudents)
    .innerJoin(lessons, eq(lessons.id, lessonStudents.lessonId))
    .where(eq(lessonStudents.studentId, userId));

  const students = await db
    .selectDistinct({ id: lessonStudents.studentId })
    .from(lessonStudents)
    .innerJoin(lessons, eq(lessons.id, lessonStudents.lessonId))
    .where(eq(lessons.tutorId, userId));

  return new Set([...tutors, ...students].map((row) => row.id));
}
