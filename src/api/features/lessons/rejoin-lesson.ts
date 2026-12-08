import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";

import { formatDay } from "../../../shared/calendar/format-day";
import { parisDate } from "../../../shared/calendar/paris-time";
import {
  conversations,
  lessonStudents,
  lessons,
  openHours,
  requests,
  rooms,
  users,
} from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { roomLoad } from "../../lib/schedule/room-availability";
import type { SchoolCalendarData } from "../../lib/schedule/school-calendar";
import type { Viewer } from "../../lib/viewer";
import { addConversationMembers } from "../conversations/create-conversation";
import { notify } from "../notifications/notify";

// The place given back may have gone to someone else since: the tutor's or the Open Hour's limit,
// and the room's seats, are checked again as for any booking.
async function checkPlaceLeft(db: Db, lesson: typeof lessons.$inferSelect, seated: number) {
  const [openHour] = await db
    .select({ capacity: openHours.capacity })
    .from(openHours)
    .where(eq(openHours.lessonId, lesson.id));

  const [tutor] = await db
    .select({ maxStudents: users.maxStudents })
    .from(users)
    .where(eq(users.id, lesson.tutorId));

  // A group's lessons hold its members, whatever the tutor's usual limit.
  const capacity = openHour?.capacity ?? (lesson.groupId ? null : (tutor?.maxStudents ?? null));

  if (capacity !== null && seated >= capacity) {
    throw new HTTPException(409, { message: "La séance est complète." });
  }

  const [room] = lesson.roomId
    ? await db.select().from(rooms).where(eq(rooms.id, lesson.roomId))
    : [];

  if (room && !room.isDefault) {
    const load = await roomLoad(db, {
      slot: lesson,
      periodCount: lesson.periodCount,
      tutorId: lesson.tutorId,
    });

    if ((load.get(room.id) ?? 0) >= room.capacity) {
      throw new HTTPException(409, { message: "La salle est pleine." });
    }
  }
}

/** Gives a student back the seat they cancelled, while the lesson is still to come. */
export async function rejoinLesson(
  env: Env,
  db: Db,
  calendar: SchoolCalendarData,
  viewer: Viewer,
  lessonId: string,
) {
  const [lesson] = await db.select().from(lessons).where(eq(lessons.id, lessonId));

  if (!lesson || lesson.status !== "scheduled") {
    throw new HTTPException(409, { message: "Cette séance n’est plus prévue." });
  }

  const times = calendar.timesOf(lesson, lesson.periodCount);
  const hasEnded = times ? times.endsAt <= new Date() : lesson.date < parisDate(new Date());

  if (hasEnded) {
    throw new HTTPException(409, { message: "Cette séance est passée." });
  }

  const seats = await db.select().from(lessonStudents).where(eq(lessonStudents.lessonId, lessonId));

  const mySeat = seats.find((seat) => seat.studentId === viewer.id);

  if (!mySeat) {
    throw new HTTPException(403, { message: "Vous ne participez pas à cette séance." });
  }

  if (!mySeat.isCancelled) {
    return async () => undefined;
  }

  await checkPlaceLeft(db, lesson, seats.filter((seat) => !seat.isCancelled).length);

  await db
    .update(lessonStudents)
    .set({ isCancelled: false })
    .where(and(eq(lessonStudents.lessonId, lessonId), eq(lessonStudents.studentId, viewer.id)));

  if (mySeat.requestId) {
    await db
      .update(requests)
      .set({ status: "accepted" })
      .where(and(eq(requests.id, mySeat.requestId), eq(requests.status, "cancelled")));
  }

  const [conversation] = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(eq(conversations.lessonId, lessonId));

  if (conversation) {
    await addConversationMembers(db, conversation.id, [viewer.id]);
  }

  return async () => {
    await notify(env, db, [lesson.tutorId], "lesson_changed", {
      title: "Un élève vient finalement",
      body: `${viewer.name} sera là ${formatDay(lesson.date)}.`,
      link: `/seances/${lessonId}`,
    });
  };
}
