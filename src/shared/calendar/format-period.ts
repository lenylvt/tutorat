import type { periods as periodsTable } from "../db/schema";
import { formatClock } from "./format-day";

type Period = Pick<
  typeof periodsTable.$inferSelect,
  "dayOfWeek" | "number" | "startsAt" | "endsAt"
>;

// Without a day, the first day that has this period stands for all: the bell schedule is the same every day.
function findPeriod(periods: ReadonlyArray<Period>, number: number, dayOfWeek?: number) {
  return periods.find(
    (period) =>
      period.number === number && (dayOfWeek === undefined || period.dayOfWeek === dayOfWeek),
  );
}

/** "10 h 10 – 11 h 05" for a period, or "créneau 3" when the bell schedule has no such period. */
export function formatPeriod(periods: ReadonlyArray<Period>, number: number, dayOfWeek?: number) {
  const period = findPeriod(periods, number, dayOfWeek);

  return period
    ? `${formatClock(period.startsAt)} – ${formatClock(period.endsAt)}`
    : `créneau ${number}`;
}

/** "10 h 10", the start of a period, or its number when the bell schedule has no such period. */
export function formatPeriodStart(
  periods: ReadonlyArray<Period>,
  number: number,
  dayOfWeek?: number,
) {
  const period = findPeriod(periods, number, dayOfWeek);

  return period ? formatClock(period.startsAt) : String(number);
}
