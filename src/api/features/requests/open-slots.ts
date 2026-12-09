import { addDays, mondayOf } from "../../../shared/calendar/iso-date";
import { parisDate } from "../../../shared/calendar/paris-time";
import type { Db } from "../../lib/db";
import { eligibleTutors } from "../../lib/schedule/eligible-tutors";
import type { SchoolCalendarData, Slot } from "../../lib/schedule/school-calendar";
import { loadTutorAvailability } from "../../lib/schedule/tutor-availability";

// This week and the next three: the slot picker shows them one week at a time.
const SEARCH_WEEKS = 4;

type SlotSearch = {
  chapterId: string;
  studentId: string;
  minDelayHours: number;
  /** The team asking for a student sees every period, even with no tutor free. */
  isEveryPeriod?: boolean;
};

/** The earliest instant a request may ask for. */
export function earliestStart(minDelayHours: number) {
  return new Date(Date.now() + minDelayHours * 3_600_000);
}

/** Slots in this week and the next three where at least one tutor of the chapter is free, with who. */
export async function findOpenSlots(db: Db, calendar: SchoolCalendarData, search: SlotSearch) {
  const tutors = (await eligibleTutors(db, search.chapterId)).filter(
    (tutor) => tutor.id !== search.studentId,
  );

  const earliest = earliestStart(search.minDelayHours);
  const from = parisDate(earliest);
  const to = addDays(mondayOf(parisDate(new Date())), SEARCH_WEEKS * 7 - 1);

  const availability = await loadTutorAvailability(db, calendar, from, to);

  const slots: Array<
    Slot & { startsAt: Date; endsAt: Date; tutorCount: number; tutorIds: Array<string> }
  > = [];

  for (let date = from; date <= to; date = addDays(date, 1)) {
    if (!calendar.weekOf(date)) {
      continue;
    }

    for (const period of calendar.periodsOn(date)) {
      const slot = { date, periodNumber: period.number };
      const times = calendar.timesOf(slot);

      // The ids let the form keep only the slots of the tutor the student asks by name.
      const tutorIds = tutors
        .filter((tutor) => availability.isFree(tutor.id, slot))
        .map((tutor) => tutor.id);

      if (times && times.startsAt >= earliest && (search.isEveryPeriod || tutorIds.length > 0)) {
        slots.push({ ...slot, ...times, tutorCount: tutorIds.length, tutorIds });
      }
    }
  }

  return slots;
}

/** A requested slot must be a school period, far enough ahead. */
export function isRequestableSlot(calendar: SchoolCalendarData, slot: Slot, minDelayHours: number) {
  const times = calendar.timesOf(slot);

  return (
    times !== null &&
    calendar.weekOf(slot.date) !== null &&
    times.startsAt >= earliestStart(minDelayHours)
  );
}
