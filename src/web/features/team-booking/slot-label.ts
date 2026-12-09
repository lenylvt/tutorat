import { formatDay } from "@/shared/calendar/format-day";
import { formatPeriod } from "@/shared/calendar/format-period";
import { dayOfWeek } from "@/shared/calendar/iso-date";

type Period = Parameters<typeof formatPeriod>[0][number];

/** "lundi 3 mars, 10 h 10 – 11 h 05": a request's slot as the team reads it. */
export function slotLabel(
  periods: ReadonlyArray<Period>,
  slot: { date: string; periodNumber: number },
) {
  return `${formatDay(slot.date)}, ${formatPeriod(periods, slot.periodNumber, dayOfWeek(slot.date))}`;
}
