const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Europe/Paris",
});

const shortDayFormat = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const dateTimeFormat = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Europe/Paris",
});

const relative = new Intl.RelativeTimeFormat("fr-FR", { numeric: "auto" });
const numberFormat = new Intl.NumberFormat("fr-FR");

/** "mar. 12 janv." for a "YYYY-MM-DD" day. */
export function formatShortDay(date: string) {
  return shortDayFormat.format(new Date(`${date}T12:00:00Z`));
}

/** "10:10 – 11:05" from two ISO instants, in Paris time. */
export function formatTimeRange(startsAt: string | null, endsAt: string | null) {
  if (!startsAt || !endsAt) {
    return "";
  }

  return timeFormat.formatRange(new Date(startsAt), new Date(endsAt));
}

export function formatDateTime(at: string) {
  return dateTimeFormat.format(new Date(at));
}

/** "il y a 3 heures", "hier". */
export function formatAgo(at: string, now = new Date()) {
  const seconds = (new Date(at).getTime() - now.getTime()) / 1000;

  const steps = [
    [60, "second"],
    [3600, "minute"],
    [86_400, "hour"],
    [604_800, "day"],
    [Infinity, "week"],
  ] as const;

  const divisors = { second: 1, minute: 60, hour: 3600, day: 86_400, week: 604_800 };
  const unit = steps.find(([limit]) => Math.abs(seconds) < limit)?.[1] ?? "week";

  return relative.format(Math.round(seconds / divisors[unit]), unit);
}

export function formatCount(value: number) {
  return numberFormat.format(value);
}

/** "3 élèves", "1 créneau": the count in the user's locale, then the word in the right number. */
export function formatCountOf(value: number, singular: string, plural = `${singular}s`) {
  return `${numberFormat.format(value)} ${value > 1 ? plural : singular}`;
}
