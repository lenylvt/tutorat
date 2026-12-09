import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { z } from "zod";

import {
  chapters,
  conversations,
  lessonStudents,
  lessons,
  rooms,
} from "../../../../shared/db/schema";
import type { lessonEditSchema } from "../../../../shared/team/lesson-edits";
import { audit } from "../../../lib/audit";
import type { Db } from "../../../lib/db";
import type { SchoolCalendarData } from "../../../lib/schedule/school-calendar";
import type { Viewer } from "../../../lib/viewer";
import {
  addConversationMembers,
  removeConversationMember,
} from "../../conversations/create-conversation";
import { notify } from "../../notifications/notify";
import { describeLesson } from "./describe-lesson";
import { requireBookable } from "./lesson-clash";
import { loadLessonTutor } from "./lesson-people";

type LessonEdit = z.infer<typeof lessonEditSchema>;

/**
 * Moves, hands over or retitles a planned lesson: another tutor, chapter, day, period, length or
 * room. Everyone in it, the tutor who leaves included, is told what it has become.
 */
export async function editLesson(
  env: Env,
  db: Db,
  calendar: SchoolCalendarData,
  actor: Viewer,
  lessonId: string,
  edit: LessonEdit,
) {
  const [lesson] = await db.select().from(lessons).where(eq(lessons.id, lessonId));

  if (!lesson || lesson.status !== "scheduled") {
    throw new HTTPException(409, { message: "Cette séance n’est plus prévue." });
  }

  const tutor = edit.tutorId === undefined ? null : await loadLessonTutor(db, edit.tutorId);

  const next = {
    tutorId: tutor?.id ?? lesson.tutorId,
    chapterId: edit.chapterId ?? lesson.chapterId,
    date: edit.date ?? lesson.date,
    periodNumber: edit.periodNumber ?? lesson.periodNumber,
    periodCount: edit.periodCount ?? lesson.periodCount,
    roomId: edit.roomId === undefined ? lesson.roomId : edit.roomId,
  };

  const seats = await db
    .select({ studentId: lessonStudents.studentId })
    .from(lessonStudents)
    .where(and(eq(lessonStudents.lessonId, lessonId), eq(lessonStudents.isCancelled, false)));

  const studentIds = seats.map((seat) => seat.studentId);

  await requireBookable(db, calendar, { ...next, studentIds, lessonId });

  const [chapter] = next.chapterId
    ? await db.select().from(chapters).where(eq(chapters.id, next.chapterId))
    : [];

  if (next.chapterId && !chapter) {
    throw new HTTPException(400, { message: "Ce chapitre n’existe plus." });
  }

  const [room] = next.roomId ? await db.select().from(rooms).where(eq(rooms.id, next.roomId)) : [];

  await db
    .update(lessons)
    .set({
      ...next,
      subjectId: chapter?.subjectId ?? lesson.subjectId,
      isRoomPending: edit.roomId === undefined ? lesson.isRoomPending : false,
      // A new time deserves new reminders.
      remindedDayBeforeAt: null,
      remindedHourBeforeAt: null,
    })
    .where(eq(lessons.id, lessonId));

  if (next.tutorId !== lesson.tutorId) {
    const [conversation] = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(eq(conversations.lessonId, lessonId));

    if (conversation) {
      await removeConversationMember(db, conversation.id, lesson.tutorId);

      await addConversationMembers(db, conversation.id, [next.tutorId]);
    }
  }

  await audit(db, actor.id, {
    action: "lesson.update",
    targetType: "lesson",
    targetId: lessonId,
    before: lesson,
    after: edit,
  });

  const summary = describeLesson(calendar, next, chapter?.title ?? null);

  return async () => {
    await notify(env, db, [lesson.tutorId, next.tutorId, ...studentIds], "lesson_changed", {
      title: "Séance modifiée",
      body: `${summary}${room ? ` · ${room.name}` : ""}${tutor ? `, avec ${tutor.name}` : ""}`,
      link: `/seances/${lessonId}`,
    });
  };
}
