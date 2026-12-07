import { eq } from "drizzle-orm";

import { parisInstant } from "../../../shared/calendar/paris-time";
import { weekOf } from "../../../shared/calendar/school-week";
import { dayOfWeek } from "../../../shared/calendar/iso-date";
import { holidays, periods, schoolYears } from "../../../shared/db/schema";
import type { Db } from "../db";

export type Slot = { date: string; periodNumber: number };

/** The current school year, its holidays and the bell schedule, loaded once per request. */
export async function loadSchoolCalendar(db: Db) {
  const [year] = await db
    .select()
    .from(schoolYears)
    .where(eq(schoolYears.isCurrent, true))
    .limit(1);

  const holidayRows = year
    ? await db.select().from(holidays).where(eq(holidays.schoolYearId, year.id))
    : [];

  const periodRows = await db.select().from(periods);

  const periodByKey = new Map(
    periodRows.map((period) => [`${period.dayOfWeek}:${period.number}`, period]),
  );

  const calendar = year ? { ...year, holidays: holidayRows } : null;

  function periodOf(slot: Slot) {
    return periodByKey.get(`${dayOfWeek(slot.date)}:${slot.periodNumber}`);
  }

  return {
    year,
    holidays: holidayRows,
    periods: periodRows.toSorted((a, b) => a.dayOfWeek - b.dayOfWeek || a.number - b.number),
    weekOf: (date: string) => (calendar ? weekOf(date, calendar) : null),
    periodOf,
    periodsOn: (date: string) =>
      periodRows
        .filter((period) => period.dayOfWeek === dayOfWeek(date))
        .toSorted((a, b) => a.number - b.number),
    /** Start and end instants of a slot lasting `count` periods, or null when the lycée has no such period. */
    timesOf: (slot: Slot, count = 1) => {
      const first = periodOf(slot);
      const last = periodOf({ ...slot, periodNumber: slot.periodNumber + count - 1 });

      if (!first || !last) {
        return null;
      }

      return {
        startsAt: parisInstant(slot.date, first.startsAt),
        endsAt: parisInstant(slot.date, last.endsAt),
      };
    },
  };
}

export type SchoolCalendarData = Awaited<ReturnType<typeof loadSchoolCalendar>>;
