import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { z } from "zod";

import { formatDay } from "../../../shared/calendar/format-day";
import { addDays } from "../../../shared/calendar/iso-date";
import {
  chapters,
  classes,
  lessons,
  openHourAudiences,
  openHours,
  subjects,
} from "../../../shared/db/schema";
import type { openHourSchema } from "../../../shared/open-hours";
import type { Db } from "../../lib/db";
import { inList } from "../../lib/in-list";
import { availableRooms } from "../../lib/schedule/room-availability";
import type { SchoolCalendarData } from "../../lib/schedule/school-calendar";
import type { Viewer } from "../../lib/viewer";
import { createConversation } from "../conversations/create-conversation";

type OpenHourInput = z.infer<typeof openHourSchema>;

// Three parameters a row: 30 rows stay under D1's 100.
const AUDIENCE_ROWS = 30;

async function checkAudience(db: Db, subjectId: string, input: OpenHourInput["audience"]) {
  const [subject] = await db.select().from(subjects).where(eq(subjects.id, subjectId));

  if (!subject?.active) {
    throw new HTTPException(400, { message: "Cette matière n’est plus proposée." });
  }

  if (input.chapterIds.length > 0) {
    const found = await db
      .select({ id: chapters.id })
      .from(chapters)
      .where(and(eq(chapters.subjectId, subjectId), inList(chapters.id, input.chapterIds)));

    if (found.length !== new Set(input.chapterIds).size) {
      throw new HTTPException(400, { message: "Un chapitre n’est pas de cette matière." });
    }
  }

  if (input.classIds.length > 0) {
    const found = await db
      .select({ id: classes.id })
      .from(classes)
      .where(inList(classes.id, input.classIds));

    if (found.length !== new Set(input.classIds).size) {
      throw new HTTPException(400, { message: "Une classe n’existe plus." });
    }
  }

  return subject;
}

async function checkSlot(
  db: Db,
  calendar: SchoolCalendarData,
  viewer: Viewer,
  input: OpenHourInput,
  date: string,
) {
  const slot = { date, periodNumber: input.periodNumber };
  const times = calendar.timesOf(slot, input.periodCount);

  if (!times) {
    throw new HTTPException(409, { message: `Cette heure n’existe pas le ${formatDay(date)}.` });
  }

  if (times.startsAt <= new Date()) {
    throw new HTTPException(409, { message: "Ce créneau est déjà passé." });
  }

  const sameDay = await db
    .select({ periodNumber: lessons.periodNumber, periodCount: lessons.periodCount })
    .from(lessons)
    .where(
      and(eq(lessons.tutorId, viewer.id), eq(lessons.date, date), eq(lessons.status, "scheduled")),
    );

  const isBusy = sameDay.some(
    (lesson) =>
      lesson.periodNumber < input.periodNumber + input.periodCount &&
      input.periodNumber < lesson.periodNumber + lesson.periodCount,
  );

  if (isBusy) {
    throw new HTTPException(409, {
      message: `Vous avez déjà une séance le ${formatDay(date)} à cette heure.`,
    });
  }

  if (input.roomId === null) {
    return;
  }

  const room = (
    await availableRooms(db, calendar, { slot, periodCount: input.periodCount, tutorId: viewer.id })
  ).find((candidate) => candidate.id === input.roomId);

  if (!room) {
    throw new HTTPException(409, {
      message: `Cette salle n’est pas ouverte pour vous le ${formatDay(date)}.`,
    });
  }

  if (room.seatsLeft < input.capacity) {
    throw new HTTPException(409, {
      message: `${room.name} n’a que ${Math.max(room.seatsLeft, 0)} places libres le ${formatDay(date)}.`,
    });
  }
}

/**
 * One lesson per week asked for, holidays skipped, each with its places, filters and chat. Every
 * date is checked before anything is written, so a conflict leaves nothing half created.
 */
export async function createOpenHours(
  db: Db,
  calendar: SchoolCalendarData,
  viewer: Viewer,
  input: OpenHourInput,
) {
  const subject = await checkAudience(db, input.subjectId, input.audience);

  const dates = Array.from({ length: input.weeks }, (_, week) =>
    addDays(input.date, week * 7),
  ).filter((date) => calendar.weekOf(date) !== null);

  if (dates.length === 0) {
    throw new HTTPException(409, { message: "Ces dates tombent pendant les vacances." });
  }

  for (const date of dates) {
    await checkSlot(db, calendar, viewer, input, date);
  }

  const { levels, tracks, classIds, chapterIds } = input.audience;

  const audience = [
    ...levels.map((value) => ({ kind: "level" as const, value })),
    ...tracks.map((value) => ({ kind: "track" as const, value })),
    ...[...new Set(classIds)].map((value) => ({ kind: "class" as const, value })),
    ...[...new Set(chapterIds)].map((value) => ({ kind: "chapter" as const, value })),
  ];

  const lessonIds: Array<string> = [];

  for (const date of dates) {
    const lessonId = crypto.randomUUID();

    await db.insert(lessons).values({
      id: lessonId,
      tutorId: viewer.id,
      subjectId: subject.id,
      // A single chapter names the lesson; several stay in the filters.
      chapterId: chapterIds.length === 1 ? (chapterIds[0] ?? null) : null,
      date,
      periodNumber: input.periodNumber,
      periodCount: input.periodCount,
      roomId: input.roomId,
    });

    await db.insert(openHours).values({
      lessonId,
      capacity: input.capacity,
      description: input.description === "" ? null : input.description,
    });

    for (let start = 0; start < audience.length; start += AUDIENCE_ROWS) {
      await db
        .insert(openHourAudiences)
        .values(audience.slice(start, start + AUDIENCE_ROWS).map((row) => ({ lessonId, ...row })));
    }

    await createConversation(db, { type: "lesson", lessonId, memberIds: [viewer.id] });

    lessonIds.push(lessonId);
  }

  return { lessonIds, dates, subject };
}
