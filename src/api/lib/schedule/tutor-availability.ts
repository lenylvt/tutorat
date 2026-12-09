import { and, eq, gte, lte } from "drizzle-orm";

import { dayOfWeek } from "../../../shared/calendar/iso-date";
import { availabilities, availabilityExceptions, lessons } from "../../../shared/db/schema";
import type { Db } from "../db";
import type { SchoolCalendarData, Slot } from "./school-calendar";

// The periods a lesson of this many periods covers, from its first one.
function periodsOf(slot: Slot, periodCount: number) {
  return Array.from({ length: periodCount }, (_, offset) => ({
    ...slot,
    periodNumber: slot.periodNumber + offset,
  }));
}

/**
 * Who is free when, between two dates: weekly A/B availabilities, dated exceptions,
 * minus the periods already taken by a lesson (group lessons included).
 */
export async function loadTutorAvailability(
  db: Db,
  calendar: SchoolCalendarData,
  from: string,
  to: string,
) {
  const weekly = await db.select().from(availabilities);

  const exceptions = await db
    .select()
    .from(availabilityExceptions)
    .where(and(gte(availabilityExceptions.date, from), lte(availabilityExceptions.date, to)));

  const taken = await db
    .select({
      tutorId: lessons.tutorId,
      date: lessons.date,
      periodNumber: lessons.periodNumber,
      periodCount: lessons.periodCount,
    })
    .from(lessons)
    .where(and(eq(lessons.status, "scheduled"), gte(lessons.date, from), lte(lessons.date, to)));

  const weeklyKeys = new Set(
    weekly.map((row) => `${row.tutorId}:${row.dayOfWeek}:${row.periodNumber}:${row.week}`),
  );

  function isBusy(tutorId: string, slot: Slot) {
    return taken.some(
      (lesson) =>
        lesson.tutorId === tutorId &&
        lesson.date === slot.date &&
        slot.periodNumber >= lesson.periodNumber &&
        slot.periodNumber < lesson.periodNumber + lesson.periodCount,
    );
  }

  function declares(tutorId: string, slot: Slot) {
    const week = calendar.weekOf(slot.date);

    if (!week) {
      return false;
    }

    const exception =
      exceptions.find(
        (row) =>
          row.tutorId === tutorId &&
          row.date === slot.date &&
          row.periodNumber === slot.periodNumber,
      ) ??
      exceptions.find(
        (row) => row.tutorId === tutorId && row.date === slot.date && row.periodNumber === null,
      );

    if (exception) {
      return exception.isAvailable;
    }

    return weeklyKeys.has(`${tutorId}:${dayOfWeek(slot.date)}:${slot.periodNumber}:${week}`);
  }

  return {
    /** Not already teaching, whatever the dispos say: what the team checks when it books. */
    isUnbooked(tutorId: string, slot: Slot, periodCount = 1) {
      return periodsOf(slot, periodCount).every((period) => !isBusy(tutorId, period));
    },
    /** Declared available for every period of the slot, booked or not. */
    hasDeclared(tutorId: string, slot: Slot, periodCount = 1) {
      return periodsOf(slot, periodCount).every((period) => declares(tutorId, period));
    },
    /** Declared available and not already teaching, for every period of the slot. */
    isFree(tutorId: string, slot: Slot, periodCount = 1) {
      return periodsOf(slot, periodCount).every(
        (period) => declares(tutorId, period) && !isBusy(tutorId, period),
      );
    },
  };
}
