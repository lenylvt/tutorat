import { z } from "zod";

/** A calendar day as "YYYY-MM-DD", the lycée's local date (no time, no zone). */
export const isoDateSchema = z.iso.date();

// Dates are handled at noon UTC so adding days never crosses a daylight-saving edge.
function toNoonUtc(date: string) {
  return new Date(`${date}T12:00:00Z`);
}

export function addDays(date: string, days: number) {
  const day = toNoonUtc(date);

  day.setUTCDate(day.getUTCDate() + days);

  return day.toISOString().slice(0, 10);
}

/** 1 = Monday … 7 = Sunday. */
export function dayOfWeek(date: string) {
  const day = toNoonUtc(date).getUTCDay();

  return day === 0 ? 7 : day;
}

export function mondayOf(date: string) {
  return addDays(date, 1 - dayOfWeek(date));
}

export function daysBetween(from: string, to: string) {
  return Math.round((toNoonUtc(to).getTime() - toNoonUtc(from).getTime()) / 86_400_000);
}
