import { and, eq, gte, ne } from "drizzle-orm";

import { parisDate } from "../../../shared/calendar/paris-time";
import {
  chapters,
  classes,
  lessonStudents,
  lessons,
  requestOffers,
  requestSlots,
  requests,
  subjects,
  tutorChapters,
  users,
} from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import type { SchoolCalendarData } from "../../lib/schedule/school-calendar";
import { loadTutorAvailability } from "../../lib/schedule/tutor-availability";
import type { Viewer } from "../../lib/viewer";
import { linkedFiles } from "../files/file-links";
import { isVisibleTo } from "./request-visibility";
import { inList } from "../../lib/in-list";

// When a request chosen for this tutor goes out to everyone; null once it has, or for others.
function reservedUntil(
  request: { targetTutorId: string | null; exclusiveUntil: Date | null },
  tutorId: string,
  now: Date,
) {
  return request.targetTutorId === tutorId &&
    request.exclusiveUntil !== null &&
    request.exclusiveUntil > now
    ? request.exclusiveUntil
    : null;
}

/**
 * The tutor's inbox. Questions come one by one, oldest first, the ones asked of this tutor on top.
 * Lesson requests make one card per chapter and slot, holding every request that fits it,
 * so several students on the same chapter can be accepted together. A card that matches
 * one of the tutor's lessons with seats left offers to add the students to it.
 */
export async function buildInbox(
  db: Db,
  calendar: SchoolCalendarData,
  viewer: Viewer,
  isTeamActing = false,
) {
  const now = new Date();

  const myChapters = await db
    .select({ chapterId: tutorChapters.chapterId })
    .from(tutorChapters)
    .where(eq(tutorChapters.tutorId, viewer.id));

  if (myChapters.length === 0) {
    return { questions: [], cards: [] };
  }

  const open = await db
    .select({
      request: requests,
      chapterTitle: chapters.title,
      subjectName: subjects.name,
      studentName: users.name,
      classCode: classes.code,
    })
    .from(requests)
    .innerJoin(chapters, eq(chapters.id, requests.chapterId))
    .innerJoin(subjects, eq(subjects.id, chapters.subjectId))
    .innerJoin(users, eq(users.id, requests.studentId))
    .leftJoin(classes, eq(classes.id, users.classId))
    .where(
      and(
        eq(requests.status, "open"),
        ne(requests.studentId, viewer.id),
        inList(
          requests.chapterId,
          myChapters.map((row) => row.chapterId),
        ),
      ),
    );

  const declined = await db
    .select()
    .from(requestOffers)
    .where(eq(requestOffers.tutorId, viewer.id));

  const visible = open.filter(
    (row) =>
      // The team acting for the tutor sees past an exclusivity given to someone else.
      (isTeamActing || isVisibleTo(row.request, viewer.id, now)) &&
      !declined.some((offer) => offer.requestId === row.request.id),
  );

  const attached = await linkedFiles(
    db,
    "request",
    visible.map((row) => row.request.id),
  );

  function filesOf(requestId: string) {
    return attached.filter((file) => file.targetId === requestId);
  }

  const questions = visible
    .filter((row) => row.request.kind === "chat")
    .map((row) => ({
      id: row.request.id,
      chapterId: row.request.chapterId,
      chapterTitle: row.chapterTitle,
      subjectName: row.subjectName,
      studentName: row.studentName,
      classCode: row.classCode,
      question: row.request.message ?? "",
      files: filesOf(row.request.id),
      askedAt: row.request.createdAt,
      isForMe: row.request.targetTutorId === viewer.id,
      exclusiveUntil: reservedUntil(row.request, viewer.id, now),
    }))
    .toSorted(
      (a, b) => Number(b.isForMe) - Number(a.isForMe) || a.askedAt.getTime() - b.askedAt.getTime(),
    );

  if (visible.every((row) => row.request.kind === "chat")) {
    return { questions, cards: [] };
  }

  const slots = await db
    .select()
    .from(requestSlots)
    .where(
      inList(
        requestSlots.requestId,
        visible.map((row) => row.request.id),
      ),
    );

  const dates = slots.map((slot) => slot.date).toSorted();

  const availability = await loadTutorAvailability(
    db,
    calendar,
    dates[0] ?? "",
    dates.at(-1) ?? "",
  );

  const myLessons = await db
    .select()
    .from(lessons)
    .where(
      and(
        eq(lessons.tutorId, viewer.id),
        eq(lessons.status, "scheduled"),
        gte(lessons.date, parisDate(now)),
      ),
    );

  const seats = myLessons.length
    ? await db
        .select({ lessonId: lessonStudents.lessonId })
        .from(lessonStudents)
        .where(
          and(
            inList(
              lessonStudents.lessonId,
              myLessons.map((lesson) => lesson.id),
            ),
            eq(lessonStudents.isCancelled, false),
          ),
        )
    : [];

  const cards = new Map<
    string,
    {
      key: string;
      chapterId: string;
      chapterTitle: string;
      subjectName: string;
      date: string;
      periodNumber: number;
      startsAt: Date;
      endsAt: Date;
      lessonId: string | null;
      seatsLeft: number;
      requests: Array<{
        id: string;
        studentId: string;
        studentName: string;
        classCode: string | null;
        message: string | null;
        files: ReturnType<typeof filesOf>;
        askedAt: Date;
        isForMe: boolean;
        exclusiveUntil: Date | null;
      }>;
    }
  >();

  for (const slot of slots) {
    const row = visible.find((candidate) => candidate.request.id === slot.requestId);
    const times = calendar.timesOf(slot);

    if (!row || !times || times.startsAt <= now) {
      continue;
    }

    const lesson = myLessons.find(
      (candidate) =>
        candidate.chapterId === row.request.chapterId &&
        candidate.date === slot.date &&
        candidate.periodNumber === slot.periodNumber,
    );

    const isOpenToTutor = isTeamActing
      ? availability.isUnbooked(viewer.id, slot)
      : availability.isFree(viewer.id, slot);

    if (!lesson && !isOpenToTutor) {
      continue;
    }

    const taken = lesson ? seats.filter((seat) => seat.lessonId === lesson.id).length : 0;
    const key = `${row.request.chapterId}|${slot.date}|${slot.periodNumber}`;

    const card = cards.get(key) ?? {
      key,
      chapterId: row.request.chapterId,
      chapterTitle: row.chapterTitle,
      subjectName: row.subjectName,
      date: slot.date,
      periodNumber: slot.periodNumber,
      ...times,
      lessonId: lesson?.id ?? null,
      seatsLeft: viewer.maxStudents - taken,
      requests: [],
    };

    card.requests.push({
      id: row.request.id,
      studentId: row.request.studentId,
      studentName: row.studentName,
      classCode: row.classCode,
      message: row.request.message,
      files: filesOf(row.request.id),
      askedAt: row.request.createdAt,
      isForMe: row.request.targetTutorId === viewer.id,
      exclusiveUntil: reservedUntil(row.request, viewer.id, now),
    });

    cards.set(key, card);
  }

  return {
    questions,
    cards: [...cards.values()]
      .filter((card) => isTeamActing || card.seatsLeft > 0)
      .toSorted(
        (a, b) =>
          Number(b.lessonId !== null) - Number(a.lessonId !== null) ||
          b.requests.length - a.requests.length ||
          a.startsAt.getTime() - b.startsAt.getTime(),
      ),
  };
}
