import { and, eq, sql } from "drizzle-orm";

import { lessonStudents } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";

/**
 * Seats the student if a place is left. Counting and inserting are one statement, so two students
 * taking the last place at the same moment never push the Open Hour past its capacity.
 */
export async function takeSeat(db: Db, lessonId: string, studentId: string, capacity: number) {
  await db.run(sql`
    insert into lesson_students (lesson_id, student_id, is_cancelled)
    select ${lessonId}, ${studentId}, 0
    where (
      select count(*) from lesson_students where lesson_id = ${lessonId} and is_cancelled = 0
    ) < ${capacity}
    on conflict (lesson_id, student_id) do update set is_cancelled = 0
  `);

  const [seat] = await db
    .select({ lessonId: lessonStudents.lessonId })
    .from(lessonStudents)
    .where(
      and(
        eq(lessonStudents.lessonId, lessonId),
        eq(lessonStudents.studentId, studentId),
        eq(lessonStudents.isCancelled, false),
      ),
    );

  return seat !== undefined;
}
