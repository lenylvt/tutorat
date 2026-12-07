import { formatPeriod } from "@/shared/calendar/format-period";
import type { School } from "@/web/features/session";

const DAY_NAMES = ["", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

export const WEEK_RULE_OPTIONS = [
  { value: "both", label: "Toutes les semaines" },
  { value: "A", label: "Semaine A" },
  { value: "B", label: "Semaine B" },
] as const;

/** "Le lundi, 10 h 10 – 11 h 05, semaine A" */
export function describeSchedule(
  schedule: { dayOfWeek: number; periodNumber: number; week: string },
  periods: School["periods"],
) {
  const week = schedule.week === "both" ? "" : `, semaine ${schedule.week}`;

  const time = formatPeriod(periods, schedule.periodNumber, schedule.dayOfWeek);

  return `Le ${DAY_NAMES[schedule.dayOfWeek] ?? ""}, ${time}${week}`;
}
