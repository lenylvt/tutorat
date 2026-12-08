import { addDays, mondayOf } from "@/shared/calendar/iso-date";

const dayMonthFormat = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

function weekTitle(monday: string, thisMonday: string) {
  if (monday === thisMonday) {
    return "Cette semaine";
  }

  if (monday === addDays(thisMonday, 7)) {
    return "Semaine prochaine";
  }

  if (monday === addDays(thisMonday, -7)) {
    return "Semaine dernière";
  }

  return `Semaine du ${dayMonthFormat.format(new Date(`${monday}T12:00:00Z`))}`;
}

/** Lessons cut into weeks, in the order they came, each titled the way a student says it. */
export function lessonWeeks<Lesson extends { date: string }>(
  lessons: ReadonlyArray<Lesson>,
  today: string,
) {
  const thisMonday = mondayOf(today);
  const weeks = new Map<string, Array<Lesson>>();

  for (const lesson of lessons) {
    const monday = mondayOf(lesson.date);

    weeks.set(monday, [...(weeks.get(monday) ?? []), lesson]);
  }

  return [...weeks].map(([monday, weekLessons]) => ({
    monday,
    title: weekTitle(monday, thisMonday),
    lessons: weekLessons,
  }));
}
