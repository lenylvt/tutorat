import { and, eq, inArray } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";

import {
  chapters,
  lessonStudents,
  lessons,
  requestOffers,
  requests,
} from "../../../../shared/db/schema";
import { audit } from "../../../lib/audit";
import type { Db } from "../../../lib/db";
import type { SchoolCalendarData } from "../../../lib/schedule/school-calendar";
import type { Viewer } from "../../../lib/viewer";
import { notify } from "../../notifications/notify";
import { describeLesson } from "./describe-lesson";
import { requireBookable } from "./lesson-clash";

/**
 * Brings back a lesson cancelled by mistake. Its requests went back online when it was cancelled:
 * those still waiting return to it; a student whose request another tutor took meanwhile stays
 * with that tutor.
 */
export async function restoreLesson(
  env: Env,
  db: Db,
  calendar: SchoolCalendarData,
  actor: Viewer,
  lessonId: string,
) {
  const [lesson] = await db.select().from(lessons).where(eq(lessons.id, lessonId));

  if (!lesson || lesson.status !== "cancelled") {
    throw new HTTPException(409, { message: "Cette séance n’est pas annulée." });
  }

  const times = calendar.timesOf(lesson, lesson.periodCount);

  if (!times || times.startsAt <= new Date()) {
    throw new HTTPException(409, { message: "Cette séance est déjà passée." });
  }

  const seats = await db
    .select()
    .from(lessonStudents)
    .where(and(eq(lessonStudents.lessonId, lessonId), eq(lessonStudents.isCancelled, false)));

  const requestIds = seats.flatMap((seat) => (seat.requestId ? [seat.requestId] : []));

  const waiting =
    requestIds.length === 0
      ? []
      : await db
          .select({ id: requests.id })
          .from(requests)
          .where(and(inArray(requests.id, requestIds), eq(requests.status, "open")));

  const waitingIds = new Set(waiting.map((row) => row.id));

  const returning = seats.filter((seat) => !seat.requestId || waitingIds.has(seat.requestId));
  const gone = seats.filter((seat) => seat.requestId && !waitingIds.has(seat.requestId));

  await requireBookable(db, calendar, {
    ...lesson,
    studentIds: returning.map((seat) => seat.studentId),
    lessonId,
  });

  await db.update(lessons).set({ status: "scheduled" }).where(eq(lessons.id, lessonId));

  if (waitingIds.size > 0) {
    await db
      .update(requests)
      .set({ status: "accepted", lessonId })
      .where(inArray(requests.id, [...waitingIds]));

    // The tutor's "declined" marks were written by the cancellation itself.
    await db
      .delete(requestOffers)
      .where(
        and(
          inArray(requestOffers.requestId, [...waitingIds]),
          eq(requestOffers.tutorId, lesson.tutorId),
        ),
      );
  }

  for (const seat of gone) {
    await db
      .update(lessonStudents)
      .set({ isCancelled: true })
      .where(
        and(eq(lessonStudents.lessonId, lessonId), eq(lessonStudents.studentId, seat.studentId)),
      );
  }

  await audit(db, actor.id, { action: "lesson.restore", targetType: "lesson", targetId: lessonId });

  const [chapter] = lesson.chapterId
    ? await db.select().from(chapters).where(eq(chapters.id, lesson.chapterId))
    : [];

  return async () => {
    await notify(
      env,
      db,
      [lesson.tutorId, ...returning.map((seat) => seat.studentId)],
      "lesson_changed",
      {
        title: "Séance rétablie",
        body: describeLesson(calendar, lesson, chapter?.title ?? null),
        link: `/seances/${lessonId}`,
      },
    );
  };
}
