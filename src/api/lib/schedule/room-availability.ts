import { and, eq, inArray, ne } from "drizzle-orm";

import { dayOfWeek } from "../../../shared/calendar/iso-date";
import {
  lessonStudents,
  lessons,
  roomAccess,
  roomOpenings,
  rooms,
} from "../../../shared/db/schema";
import type { Db } from "../db";
import type { SchoolCalendarData, Slot } from "./school-calendar";

type RoomQuery = {
  slot: Slot;
  periodCount: number;
  /** null: a team member moving a lesson, who may use any room. */
  tutorId: string | null;
  ignoreLessonId?: string;
};

/** Students already seated in each room during a slot (tutors don't count). */
export async function roomLoad(db: Db, query: RoomQuery) {
  const sameDay = await db
    .select({
      id: lessons.id,
      roomId: lessons.roomId,
      periodNumber: lessons.periodNumber,
      periodCount: lessons.periodCount,
    })
    .from(lessons)
    .where(
      and(
        eq(lessons.date, query.slot.date),
        eq(lessons.status, "scheduled"),
        ne(lessons.id, query.ignoreLessonId ?? ""),
      ),
    );

  const overlapping = sameDay.filter(
    (lesson) =>
      lesson.periodNumber < query.slot.periodNumber + query.periodCount &&
      query.slot.periodNumber < lesson.periodNumber + lesson.periodCount,
  );

  const load = new Map<string, number>();

  if (overlapping.length === 0) {
    return load;
  }

  const seats = await db
    .select({ lessonId: lessonStudents.lessonId })
    .from(lessonStudents)
    .where(
      and(
        inArray(
          lessonStudents.lessonId,
          overlapping.map((lesson) => lesson.id),
        ),
        eq(lessonStudents.isCancelled, false),
      ),
    );

  for (const lesson of overlapping) {
    if (lesson.roomId) {
      const students = seats.filter((seat) => seat.lessonId === lesson.id).length;

      load.set(lesson.roomId, (load.get(lesson.roomId) ?? 0) + students);
    }
  }

  return load;
}

/**
 * Rooms open during the slot, that the tutor may use, with their remaining seats.
 * A room without declared openings is open every period.
 */
export async function availableRooms(db: Db, calendar: SchoolCalendarData, query: RoomQuery) {
  const week = calendar.weekOf(query.slot.date);

  const activeRooms = await db.select().from(rooms).where(eq(rooms.active, true));

  const openings = await db.select().from(roomOpenings);

  const access = query.tutorId
    ? await db.select().from(roomAccess).where(eq(roomAccess.tutorId, query.tutorId))
    : [];

  const load = await roomLoad(db, query);

  const day = dayOfWeek(query.slot.date);

  const periodsNeeded = Array.from(
    { length: query.periodCount },
    (_, offset) => query.slot.periodNumber + offset,
  );

  return activeRooms
    .filter((room) => {
      if (room.isDefault || query.tutorId === null) {
        return true;
      }

      const isAllowed = room.isOpenToAll || access.some((entry) => entry.roomId === room.id);
      const roomOpeningRows = openings.filter((opening) => opening.roomId === room.id);

      const isOpen =
        roomOpeningRows.length === 0 ||
        periodsNeeded.every((periodNumber) =>
          roomOpeningRows.some(
            (opening) =>
              opening.dayOfWeek === day &&
              opening.periodNumber === periodNumber &&
              (opening.week === "both" || opening.week === week),
          ),
        );

      return isAllowed && isOpen;
    })
    .map((room) => ({
      id: room.id,
      name: room.name,
      capacity: room.capacity,
      isDefault: room.isDefault,
      seatsLeft: room.capacity - (load.get(room.id) ?? 0),
    }))
    .toSorted(
      (a, b) => Number(b.isDefault) - Number(a.isDefault) || a.name.localeCompare(b.name, "fr"),
    );
}
