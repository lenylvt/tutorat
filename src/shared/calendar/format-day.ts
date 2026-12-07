const dayFormat = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** "mardi 12 janvier" for a "YYYY-MM-DD" day. */
export function formatDay(date: string) {
  return dayFormat.format(new Date(`${date}T12:00:00Z`));
}

/** "8 h 05" for "08:05". */
export function formatClock(time: string) {
  const [hours = "0", minutes = "00"] = time.split(":");

  return `${Number(hours)} h ${minutes}`;
}
