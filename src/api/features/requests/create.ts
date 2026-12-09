import { and, count, eq, inArray } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { z } from "zod";

import {
  chapters,
  lessonStudents,
  lessons,
  requestSlots,
  requests,
  users,
} from "../../../shared/db/schema";
import type { createRequestSchema } from "../../../shared/requests";
import type { Db } from "../../lib/db";
import { eligibleTutors } from "../../lib/schedule/eligible-tutors";
import type { SchoolCalendarData, Slot } from "../../lib/schedule/school-calendar";
import { getSettings } from "../../lib/settings";
import type { Viewer } from "../../lib/viewer";
import { linkFiles } from "../files/file-links";
import { isRequestableSlot } from "./open-slots";

type NewRequest = z.infer<typeof createRequestSchema>;

// A new request that fits a lesson already planned, with seats left, goes to that tutor first.
async function findJoinableTutor(
  db: Db,
  chapterId: string,
  slots: Array<Slot>,
  tutorIds: Set<string>,
) {
  const candidates = await db
    .select({
      id: lessons.id,
      tutorId: lessons.tutorId,
      date: lessons.date,
      periodNumber: lessons.periodNumber,
      maxStudents: users.maxStudents,
    })
    .from(lessons)
    .innerJoin(users, eq(users.id, lessons.tutorId))
    .where(
      and(
        eq(lessons.chapterId, chapterId),
        eq(lessons.status, "scheduled"),
        inArray(
          lessons.date,
          slots.map((slot) => slot.date),
        ),
      ),
    );

  for (const lesson of candidates) {
    const isOnSlot = slots.some(
      (slot) => slot.date === lesson.date && slot.periodNumber === lesson.periodNumber,
    );

    const [seated] = await db
      .select({ total: count() })
      .from(lessonStudents)
      .where(and(eq(lessonStudents.lessonId, lesson.id), eq(lessonStudents.isCancelled, false)));

    if (isOnSlot && tutorIds.has(lesson.tutorId) && (seated?.total ?? 0) < lesson.maxStudents) {
      return lesson.tutorId;
    }
  }

  return null;
}

/** Saves a request; returns who to notify (one tutor during an exclusivity, or every match). */
export async function createRequest(
  db: Db,
  calendar: SchoolCalendarData,
  viewer: Viewer,
  input: NewRequest,
  isTeamActing = false,
) {
  const settings = await getSettings(db);

  // The team asks for a student at any time ahead, even the next period.
  const minDelayHours = isTeamActing ? 0 : settings.minRequestDelayHours;

  const [chapter] = await db.select().from(chapters).where(eq(chapters.id, input.chapterId));

  if (!chapter?.active) {
    throw new HTTPException(400, { message: "Ce chapitre n’existe plus." });
  }

  // A question is answered in a chat, whenever a tutor sees it: it has no slot.
  const isLesson = input.kind === "lesson";

  const slots = isLesson
    ? [...new Map(input.slots.map((slot) => [`${slot.date}:${slot.periodNumber}`, slot])).values()]
    : [];

  if (!slots.every((slot) => isRequestableSlot(calendar, slot, minDelayHours))) {
    throw new HTTPException(400, {
      message: `Choisissez des créneaux au moins ${minDelayHours} h à l’avance.`,
    });
  }

  const tutors = await eligibleTutors(db, chapter.id);

  const tutorIds = new Set(tutors.map((tutor) => tutor.id).filter((id) => id !== viewer.id));

  if (input.targetTutorId && !tutorIds.has(input.targetTutorId)) {
    throw new HTTPException(400, { message: "Ce tuteur ne propose pas ce chapitre." });
  }

  const targetTutorId =
    input.targetTutorId ??
    (isLesson ? await findJoinableTutor(db, chapter.id, slots, tutorIds) : null);

  const now = new Date();
  const requestId = crypto.randomUUID();

  // Linked first: a file no longer in the library refuses the request before it exists.
  await linkFiles(db, viewer.id, input.fileIds ?? [], "request", requestId);

  const [request] = await db
    .insert(requests)
    .values({
      id: requestId,
      studentId: viewer.id,
      chapterId: chapter.id,
      kind: input.kind,
      message: input.message === "" ? null : input.message,
      targetTutorId,
      exclusiveUntil: targetTutorId
        ? new Date(now.getTime() + settings.exclusivityHours * 3_600_000)
        : null,
      broadcastAt: targetTutorId ? null : now,
    })
    .returning();

  if (!request) {
    throw new Error("Request not created");
  }

  if (slots.length > 0) {
    await db.insert(requestSlots).values(slots.map((slot) => ({ requestId: request.id, ...slot })));
  }

  return { request, onlyTutorId: targetTutorId ?? undefined };
}
