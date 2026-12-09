import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";

import { chapters, conversations, lessonStudents, lessons } from "../../../../shared/db/schema";
import { audit } from "../../../lib/audit";
import type { Db } from "../../../lib/db";
import type { SchoolCalendarData } from "../../../lib/schedule/school-calendar";
import type { Viewer } from "../../../lib/viewer";
import { addConversationMembers } from "../../conversations/create-conversation";
import { notify } from "../../notifications/notify";
import { describeLesson } from "./describe-lesson";
import { requireBookable } from "./lesson-clash";
import { loadLessonStudent } from "./lesson-people";

/** Seats a student in a planned lesson, past any seat limit: they are told, and so is the tutor. */
export async function seatStudent(
  env: Env,
  db: Db,
  calendar: SchoolCalendarData,
  actor: Viewer,
  lessonId: string,
  studentId: string,
) {
  const [lesson] = await db.select().from(lessons).where(eq(lessons.id, lessonId));

  if (!lesson || lesson.status !== "scheduled") {
    throw new HTTPException(409, { message: "Cette séance n’est plus prévue." });
  }

  const student = await loadLessonStudent(db, studentId);

  if (student.id === lesson.tutorId) {
    throw new HTTPException(400, { message: "Le tuteur est déjà dans sa séance." });
  }

  await requireBookable(db, calendar, {
    ...lesson,
    studentIds: [student.id],
    lessonId,
    // Only the student's own time matters here: the tutor is already in this very lesson.
    tutorId: student.id,
  });

  await db
    .insert(lessonStudents)
    .values({ lessonId, studentId: student.id })
    .onConflictDoUpdate({
      target: [lessonStudents.lessonId, lessonStudents.studentId],
      set: { isCancelled: false },
    });

  const [conversation] = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(eq(conversations.lessonId, lessonId));

  if (conversation) {
    await addConversationMembers(db, conversation.id, [student.id]);
  }

  await audit(db, actor.id, {
    action: "lesson.add_student",
    targetType: "lesson",
    targetId: lessonId,
    after: { studentId: student.id },
  });

  const [chapter] = lesson.chapterId
    ? await db.select().from(chapters).where(eq(chapters.id, lesson.chapterId))
    : [];

  const summary = describeLesson(calendar, lesson, chapter?.title ?? null);

  return async () => {
    await notify(env, db, [student.id], "request_accepted", {
      title: "Vous êtes inscrit à une séance",
      body: summary,
      link: `/seances/${lessonId}`,
    });

    await notify(env, db, [lesson.tutorId], "lesson_changed", {
      title: `${student.name} rejoint votre séance`,
      body: summary,
      link: `/seances/${lessonId}`,
    });
  };
}
