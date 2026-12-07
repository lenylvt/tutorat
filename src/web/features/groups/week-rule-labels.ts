const DAY_NAMES = ["", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

export const WEEK_RULE_OPTIONS = [
  { value: "both", label: "Toutes les semaines" },
  { value: "A", label: "Semaine A" },
  { value: "B", label: "Semaine B" },
] as const;

/** "Tous les lundis, créneau 3, semaine A" */
export function describeSchedule(schedule: {
  dayOfWeek: number;
  periodNumber: number;
  week: string;
}) {
  const week = schedule.week === "both" ? "" : `, semaine ${schedule.week}`;

  return `Le ${DAY_NAMES[schedule.dayOfWeek] ?? ""}, créneau ${schedule.periodNumber}${week}`;
}
