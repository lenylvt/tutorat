const clock = new Intl.DateTimeFormat("fr-FR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Paris",
});

const parisDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" });

const longDay = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "Europe/Paris",
});

const shortDay = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  timeZone: "Europe/Paris",
});

/** "14:05" */
export function formatClock(at: string) {
  return clock.format(new Date(at));
}

/** The Paris calendar day of an instant, "YYYY-MM-DD". */
export function dayOf(at: string | Date) {
  return parisDay.format(typeof at === "string" ? new Date(at) : at);
}

/** "Aujourd’hui", "Hier", or "lundi 7 décembre", above each day of a conversation. */
export function formatDayHeading(day: string, today: string, yesterday: string) {
  if (day === today) {
    return "Aujourd’hui";
  }

  if (day === yesterday) {
    return "Hier";
  }

  return longDay.format(new Date(`${day}T12:00:00Z`));
}

/** In the list: the time today, "hier", or a short date. */
export function formatListTime(at: string, today: string, yesterday: string) {
  const day = dayOf(at);

  if (day === today) {
    return formatClock(at);
  }

  return day === yesterday ? "hier" : shortDay.format(new Date(at));
}
