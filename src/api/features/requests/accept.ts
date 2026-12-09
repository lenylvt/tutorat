import { and, count, eq, inArray } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { z } from "zod";

import { formatClock, formatDay } from "../../../shared/calendar/format-day";
import { formatPeriod } from "../../../shared/calendar/format-period";
import { dayOfWeek } from "../../../shared/calendar/iso-date";
import {
  alerts,
  chapters,
  conversations,
  lessonStudents,
  lessons,
  requestSlots,
  requests,
  rooms,
} from "../../../shared/db/schema";
import type { acceptRequestsSchema } from "../../../shared/requests";
import type { Db } from "../../lib/db";
import { getSettings } from "../../lib/settings";
import { availableRooms, roomLoad } from "../../lib/schedule/room-availability";
import type { SchoolCalendarData, Slot } from "../../lib/schedule/school-calendar";
import { loadTutorAvailability } from "../../lib/schedule/tutor-availability";
import type { Viewer } from "../../lib/viewer";
import { addConversationMembers, createConversation } from "../conversations/create-conversation";
import { notify, teamRecipients } from "../notifications/notify";
import { publishLive } from "../live/publish-live";
import { publishRequestChange } from "./publish-request-change";
import { isVisibleTo } from "./request-visibility";

type Acceptance = z.infer<typeof acceptRequestsSchema>;

/** Alerts référents and staff once when the study room passes its threshold on a slot. */
export async function checkDefaultRoomLoad(
  env: Env,
  db: Db,
  calendar: SchoolCalendarData,
  roomId: string,
  slot: Slot,
  periodCount: number,
) {
  const [room] = await db.select().from(rooms).where(eq(rooms.id, roomId));

  if (!room?.isDefault) {
    return;
  }

  const settings = await getSettings(db);

  const students = (await roomLoad(db, { slot, periodCount, tutorId: null })).get(roomId) ?? 0;

  const targetId = `${roomId}:${slot.date}:${slot.periodNumber}`;

  if (students <= settings.defaultRoomAlertThreshold) {
    return;
  }

  const [existing] = await db
    .select()
    .from(alerts)
    .where(and(eq(alerts.kind, "room_full"), eq(alerts.targetId, targetId)));

  if (existing) {
    return;
  }

  const body = `${room.name} : ${students} élèves le ${formatDay(slot.date)}, ${formatPeriod(calendar.periods, slot.periodNumber, dayOfWeek(slot.date))}.`;

  await db.insert(alerts).values({ kind: "room_full", targetType: "room", targetId, body });

  await notify(env, db, await teamRecipients(db, true), "team_alert", {
    title: "Salle d’études chargée",
    body,
    link: "/equipe/planning",
  });
}

async function loadAcceptedRequests(
  db: Db,
  viewer: Viewer,
  acceptance: Acceptance,
  isTeamActing: boolean,
) {
  const rows = await db.select().from(requests).where(inArray(requests.id, acceptance.requestIds));

  const slots = await db
    .select()
    .from(requestSlots)
    .where(inArray(requestSlots.requestId, acceptance.requestIds));

  const now = new Date();
  const chapterIds = new Set(rows.map((row) => row.chapterId));

  const isValid =
    rows.length === acceptance.requestIds.length &&
    chapterIds.size === 1 &&
    rows.every(
      (row) =>
        row.status === "open" &&
        row.studentId !== viewer.id &&
        (isTeamActing || isVisibleTo(row, viewer.id, now)) &&
        slots.some(
          (slot) =>
            slot.requestId === row.id &&
            slot.date === acceptance.slot.date &&
            slot.periodNumber === acceptance.slot.periodNumber,
        ),
    );

  if (!isValid) {
    throw new HTTPException(409, { message: "Ces demandes ont changé. Rechargez la page." });
  }

  return rows;
}

// Claims the requests first, so two tutors accepting at once cannot both win.
async function claimRequests(db: Db, requestIds: Array<string>, lessonId: string) {
  const claimed = await db
    .update(requests)
    .set({ status: "accepted", lessonId })
    .where(and(inArray(requests.id, requestIds), eq(requests.status, "open")))
    .returning({ id: requests.id });

  if (claimed.length !== requestIds.length) {
    await db
      .update(requests)
      .set({ status: "open", lessonId: null })
      .where(
        inArray(
          requests.id,
          claimed.map((row) => row.id),
        ),
      );

    throw new HTTPException(409, {
      message: "Un autre tuteur vient d’accepter. Rechargez la page.",
    });
  }
}

async function addToExistingLesson(
  db: Db,
  viewer: Viewer,
  acceptance: Acceptance,
  lessonId: string,
  isTeamActing: boolean,
) {
  const [lesson] = await db.select().from(lessons).where(eq(lessons.id, lessonId));

  if (
    !lesson ||
    lesson.tutorId !== viewer.id ||
    lesson.status !== "scheduled" ||
    lesson.date !== acceptance.slot.date ||
    lesson.periodNumber !== acceptance.slot.periodNumber
  ) {
    throw new HTTPException(409, { message: "Cette séance a changé." });
  }

  const [seated] = await db
    .select({ total: count() })
    .from(lessonStudents)
    .where(and(eq(lessonStudents.lessonId, lesson.id), eq(lessonStudents.isCancelled, false)));

  if (!isTeamActing && (seated?.total ?? 0) + acceptance.requestIds.length > viewer.maxStudents) {
    throw new HTTPException(409, { message: "Votre séance serait trop pleine." });
  }

  return lesson;
}

async function pickRoom(
  db: Db,
  calendar: SchoolCalendarData,
  viewer: Viewer,
  acceptance: Acceptance,
  isTeamActing: boolean,
) {
  const candidates = await availableRooms(db, calendar, {
    slot: acceptance.slot,
    periodCount: acceptance.periodCount,
    tutorId: viewer.id,
  });

  const room = acceptance.roomId
    ? candidates.find((candidate) => candidate.id === acceptance.roomId)
    : candidates.find((candidate) => candidate.isDefault);

  if (
    acceptance.roomId &&
    (!room || (!isTeamActing && !room.isDefault && room.seatsLeft < acceptance.requestIds.length))
  ) {
    throw new HTTPException(409, { message: "Cette salle n’est plus libre." });
  }

  return room ?? null;
}

/** Turns one or more requests into a lesson (or adds them to one), then tells the students. */
export async function acceptRequests(
  env: Env,
  db: Db,
  calendar: SchoolCalendarData,
  viewer: Viewer,
  acceptance: Acceptance,
  isTeamActing = false,
) {
  // The team books past what only guides tutors: dispos, their maximum, a full room, a pending
  // profile, another tutor's exclusivity. A lesson already at that time still refuses.
  if (viewer.tutorStatus !== "active" && !isTeamActing) {
    throw new HTTPException(403, { message: "Votre profil de tuteur n’est pas encore validé." });
  }

  const accepted = await loadAcceptedRequests(db, viewer, acceptance, isTeamActing);

  const chapterId = accepted[0]?.chapterId ?? "";

  const [chapter] = await db.select().from(chapters).where(eq(chapters.id, chapterId));

  const times = calendar.timesOf(acceptance.slot, acceptance.periodCount);

  if (!chapter || !times || times.startsAt <= new Date()) {
    throw new HTTPException(409, { message: "Ce créneau n’est plus possible." });
  }

  let lessonId = acceptance.lessonId;
  let roomName: string | null = null;

  if (lessonId) {
    const lesson = await addToExistingLesson(db, viewer, acceptance, lessonId, isTeamActing);

    await claimRequests(db, acceptance.requestIds, lesson.id);
  } else {
    if (!isTeamActing && acceptance.requestIds.length > viewer.maxStudents) {
      throw new HTTPException(409, {
        message: `Vous acceptez au plus ${viewer.maxStudents} élèves.`,
      });
    }

    const availability = await loadTutorAvailability(
      db,
      calendar,
      acceptance.slot.date,
      acceptance.slot.date,
    );

    const isOpen = isTeamActing
      ? availability.isUnbooked(viewer.id, acceptance.slot, acceptance.periodCount)
      : availability.isFree(viewer.id, acceptance.slot, acceptance.periodCount);

    if (!isOpen) {
      throw new HTTPException(409, {
        message: isTeamActing
          ? "Ce tuteur a déjà une séance à ce créneau."
          : "Vous n’êtes plus libre sur ce créneau.",
      });
    }

    const room = await pickRoom(db, calendar, viewer, acceptance, isTeamActing);

    lessonId = crypto.randomUUID();

    roomName = room?.name ?? null;

    await claimRequests(db, acceptance.requestIds, lessonId);

    await db.insert(lessons).values({
      id: lessonId,
      tutorId: viewer.id,
      chapterId: chapter.id,
      subjectId: chapter.subjectId,
      date: acceptance.slot.date,
      periodNumber: acceptance.slot.periodNumber,
      periodCount: acceptance.periodCount,
      roomId: room?.id ?? null,
    });

    await createConversation(db, { type: "lesson", lessonId, memberIds: [viewer.id] });
  }

  await db.insert(lessonStudents).values(
    accepted.map((request) => ({
      lessonId: lessonId ?? "",
      studentId: request.studentId,
      requestId: request.id,
    })),
  );

  const [conversation] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.lessonId, lessonId));

  if (conversation) {
    await addConversationMembers(
      db,
      conversation.id,
      accepted.map((request) => request.studentId),
    );
  }

  const start = calendar.periodOf(acceptance.slot)?.startsAt;

  return {
    lessonId,
    afterResponse: async () => {
      await publishRequestChange(env, db, { chapterId: chapter.id, studentIds: [] });

      await publishLive(env, [viewer.id], ["lessons"]);

      await notify(
        env,
        db,
        accepted.map((request) => request.studentId),
        "request_accepted",
        {
          title: "Votre demande est acceptée",
          body: `${chapter.title} · ${formatDay(acceptance.slot.date)}${start ? ` à ${formatClock(start)}` : ""}${roomName ? ` · ${roomName}` : ""}, avec ${viewer.name}`,
          link: `/seances/${lessonId}`,
        },
      );

      const [lesson] = await db
        .select()
        .from(lessons)
        .where(eq(lessons.id, lessonId ?? ""));

      if (lesson?.roomId) {
        await checkDefaultRoomLoad(
          env,
          db,
          calendar,
          lesson.roomId,
          acceptance.slot,
          lesson.periodCount,
        );
      }
    },
  };
}
