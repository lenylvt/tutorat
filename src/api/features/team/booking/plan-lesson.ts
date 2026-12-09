import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { z } from "zod";

import {
  chapters,
  conversations,
  lessonStudents,
  lessons,
  rooms,
} from "../../../../shared/db/schema";
import type { teamLessonSchema } from "../../../../shared/team/lesson-edits";
import { audit } from "../../../lib/audit";
import type { Db } from "../../../lib/db";
import type { SchoolCalendarData } from "../../../lib/schedule/school-calendar";
import type { Viewer } from "../../../lib/viewer";
import { createConversation } from "../../conversations/create-conversation";
import { postMessage } from "../../conversations/post-message";
import { notify } from "../../notifications/notify";
import { describeLesson } from "./describe-lesson";
import { requireBookable } from "./lesson-clash";
import { loadLessonStudent, loadLessonTutor } from "./lesson-people";

type TeamLesson = z.infer<typeof teamLessonSchema>;

/**
 * A lesson the team plans by hand, with no request behind it: the tutor and the students are told
 * as when a request is accepted, and the lesson has its chat like any other.
 */
export async function planLesson(
  env: Env,
  db: Db,
  calendar: SchoolCalendarData,
  actor: Viewer,
  input: TeamLesson,
) {
  const [chapter] = await db.select().from(chapters).where(eq(chapters.id, input.chapterId));

  if (!chapter) {
    throw new HTTPException(400, { message: "Ce chapitre n’existe plus." });
  }

  const tutor = await loadLessonTutor(db, input.tutorId);

  const studentIds = [...new Set(input.studentIds)].filter((id) => id !== tutor.id);

  for (const studentId of studentIds) {
    await loadLessonStudent(db, studentId);
  }

  await requireBookable(db, calendar, { ...input, studentIds });

  const [room] = input.roomId
    ? await db.select().from(rooms).where(eq(rooms.id, input.roomId))
    : await db.select().from(rooms).where(eq(rooms.isDefault, true));

  if (input.roomId && !room) {
    throw new HTTPException(400, { message: "Cette salle n’existe plus." });
  }

  const lessonId = crypto.randomUUID();

  await db.insert(lessons).values({
    id: lessonId,
    tutorId: tutor.id,
    chapterId: chapter.id,
    subjectId: chapter.subjectId,
    date: input.date,
    periodNumber: input.periodNumber,
    periodCount: input.periodCount,
    roomId: room?.id ?? null,
  });

  await db.insert(lessonStudents).values(studentIds.map((studentId) => ({ lessonId, studentId })));

  const conversationId = await createConversation(db, {
    type: "lesson",
    lessonId,
    memberIds: [tutor.id, ...studentIds],
  });

  await audit(db, actor.id, {
    action: "lesson.create",
    targetType: "lesson",
    targetId: lessonId,
    after: input,
  });

  const summary = describeLesson(calendar, input, chapter.title);

  return {
    lessonId,
    afterResponse: async () => {
      if (input.message !== "") {
        const [conversation] = await db
          .select()
          .from(conversations)
          .where(eq(conversations.id, conversationId));

        if (conversation) {
          const posted = await postMessage(
            env,
            db,
            actor,
            conversation,
            { body: input.message, fileIds: [], linkType: null, linkId: null },
            true,
          );

          await posted.afterResponse();
        }
      }

      await notify(env, db, [tutor.id, ...studentIds], "request_accepted", {
        title: "Nouvelle séance prévue",
        body: `${summary}${room ? ` · ${room.name}` : ""}, avec ${tutor.name}`,
        link: `/seances/${lessonId}`,
      });
    },
  };
}
