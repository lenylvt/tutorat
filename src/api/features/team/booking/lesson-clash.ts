import { and, eq, ne } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";

import { lessonStudents, lessons, users } from "../../../../shared/db/schema";
import type { Db } from "../../../lib/db";
import { inList } from "../../../lib/in-list";
import type { SchoolCalendarData, Slot } from "../../../lib/schedule/school-calendar";

type Booking = Slot & {
  periodCount: number;
  tutorId: string;
  studentIds: ReadonlyArray<string>;
  /** The lesson being changed, which never clashes with itself. */
  lessonId?: string;
};

/**
 * What stays impossible even for the team: a period the lycée does not have, a holiday, or a person
 * already in another lesson at that time. Everything else (dispos, seats, delays) only guides.
 */
export async function requireBookable(db: Db, calendar: SchoolCalendarData, booking: Booking) {
  if (calendar.weekOf(booking.date) === null || !calendar.timesOf(booking, booking.periodCount)) {
    throw new HTTPException(409, { message: "Le lycée n’a pas cours à ce créneau." });
  }

  const sameDay = await db
    .select({
      id: lessons.id,
      tutorId: lessons.tutorId,
      periodNumber: lessons.periodNumber,
      periodCount: lessons.periodCount,
    })
    .from(lessons)
    .where(
      and(
        eq(lessons.date, booking.date),
        eq(lessons.status, "scheduled"),
        booking.lessonId === undefined ? undefined : ne(lessons.id, booking.lessonId),
      ),
    );

  const overlapping = sameDay.filter(
    (other) =>
      other.periodNumber < booking.periodNumber + booking.periodCount &&
      booking.periodNumber < other.periodNumber + other.periodCount,
  );

  if (overlapping.length === 0) {
    return;
  }

  const people = new Set([booking.tutorId, ...booking.studentIds]);

  const seats = await db
    .select({ lessonId: lessonStudents.lessonId, studentId: lessonStudents.studentId })
    .from(lessonStudents)
    .where(
      and(
        eq(lessonStudents.isCancelled, false),
        inList(
          lessonStudents.lessonId,
          overlapping.map((other) => other.id),
        ),
      ),
    );

  const busyIds = new Set<string>();

  for (const other of overlapping) {
    if (people.has(other.tutorId)) {
      busyIds.add(other.tutorId);
    }

    for (const seat of seats) {
      if (seat.lessonId === other.id && people.has(seat.studentId)) {
        busyIds.add(seat.studentId);
      }
    }
  }

  if (busyIds.size === 0) {
    return;
  }

  const busyNames = (
    await db
      .select({ name: users.name })
      .from(users)
      .where(inList(users.id, [...busyIds]))
  ).map((person) => person.name);

  throw new HTTPException(409, {
    message: `${busyNames.join(", ")} ${busyNames.length > 1 ? "ont" : "a"} déjà une séance à ce créneau.`,
  });
}
