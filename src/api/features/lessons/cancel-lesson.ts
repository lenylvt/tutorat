import { and, eq, inArray } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";

import { formatDay } from "../../../shared/calendar/format-day";
import { isTeam } from "../../../shared/roles";
import {
  cancellations,
  conversations,
  lessonStudents,
  lessons,
  openHours,
  requestOffers,
  requests,
} from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import type { Viewer } from "../../lib/viewer";
import { removeConversationMember } from "../conversations/create-conversation";
import { notify } from "../notifications/notify";
import { notifyMatchingTutors } from "../requests/notify-tutors";

/**
 * Cancels at any time, in one tap, with an optional note kept for the team.
 * The tutor (or the team) cancels the whole lesson and the requests go back online for other tutors;
 * a student cancels only their seat.
 */
export async function cancelLesson(
  env: Env,
  db: Db,
  viewer: Viewer,
  lessonId: string,
  note: string,
) {
  const [lesson] = await db.select().from(lessons).where(eq(lessons.id, lessonId));

  if (!lesson || lesson.status !== "scheduled") {
    throw new HTTPException(409, { message: "Cette séance n’est plus prévue." });
  }

  const seats = await db.select().from(lessonStudents).where(eq(lessonStudents.lessonId, lessonId));

  const mySeat = seats.find((seat) => seat.studentId === viewer.id && !seat.isCancelled);
  const isWholeLesson = lesson.tutorId === viewer.id || (!mySeat && isTeam(viewer.roles));

  if (!isWholeLesson && !mySeat) {
    throw new HTTPException(403, { message: "Vous ne participez pas à cette séance." });
  }

  await db
    .insert(cancellations)
    .values({ lessonId, userId: viewer.id, note: note === "" ? null : note });

  const when = formatDay(lesson.date);

  if (!isWholeLesson && mySeat) {
    await db
      .update(lessonStudents)
      .set({ isCancelled: true })
      .where(and(eq(lessonStudents.lessonId, lessonId), eq(lessonStudents.studentId, viewer.id)));

    if (mySeat.requestId) {
      await db
        .update(requests)
        .set({ status: "cancelled" })
        .where(eq(requests.id, mySeat.requestId));
    }

    const [conversation] = await db
      .select()
      .from(conversations)
      .where(eq(conversations.lessonId, lessonId));

    if (conversation) {
      await removeConversationMember(db, conversation.id, viewer.id);
    }

    const [openHour] = await db
      .select({ lessonId: openHours.lessonId })
      .from(openHours)
      .where(eq(openHours.lessonId, lessonId));

    // A group's lessons and a teacher's Open Hours stay for the others, even with no one left.
    const isEmpty =
      !lesson.groupId &&
      !openHour &&
      seats.every((seat) => seat.isCancelled || seat.studentId === viewer.id);

    if (isEmpty) {
      await db.update(lessons).set({ status: "cancelled" }).where(eq(lessons.id, lessonId));
    }

    return async () => {
      await notify(env, db, [lesson.tutorId], "lesson_changed", {
        title: isEmpty ? "Séance annulée" : "Un élève ne viendra pas",
        body: `${viewer.name} a annulé pour ${when}.`,
        link: `/seances/${lessonId}`,
      });
    };
  }

  await db.update(lessons).set({ status: "cancelled" }).where(eq(lessons.id, lessonId));

  const requestIds = seats.flatMap((seat) =>
    seat.requestId && !seat.isCancelled ? [seat.requestId] : [],
  );

  // The requests go back online, without the tutor who cancelled.
  if (requestIds.length > 0) {
    await db
      .update(requests)
      .set({
        status: "open",
        lessonId: null,
        targetTutorId: null,
        exclusiveUntil: null,
        broadcastAt: new Date(),
      })
      .where(inArray(requests.id, requestIds));

    await db
      .insert(requestOffers)
      .values(
        requestIds.map((requestId) => ({
          requestId,
          tutorId: lesson.tutorId,
          status: "declined" as const,
        })),
      )
      .onConflictDoNothing();
  }

  return async () => {
    await notify(
      env,
      db,
      seats.filter((seat) => !seat.isCancelled).map((seat) => seat.studentId),
      "lesson_changed",
      {
        title: "Séance annulée",
        body: requestIds.length
          ? `La séance du ${when} est annulée. Votre demande est de nouveau proposée aux tuteurs.`
          : `La séance du ${when} est annulée.`,
        link: requestIds.length ? "/accueil" : `/seances/${lessonId}`,
      },
    );

    for (const requestId of requestIds) {
      await notifyMatchingTutors(env, db, requestId);
    }
  };
}
