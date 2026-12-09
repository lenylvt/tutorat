import { addDays } from "./iso-date";

/** The same weekday `weeks` weeks in a row from `first`, keeping only the days the lycée is open. */
export function weeklyDates(first: string, weeks: number, isOpen: (date: string) => boolean) {
  return Array.from({ length: weeks }, (_, week) => addDays(first, week * 7)).filter(isOpen);
}
