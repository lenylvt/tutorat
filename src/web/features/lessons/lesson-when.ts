import { addDays } from "@/shared/calendar/iso-date";
import { formatShortDay, formatTimeRange } from "@/web/lib/format";
import { todayInParis } from "@/web/lib/today";

// The days a student checks at a glance: named, not dated.
function nearDay(date: string, today: string) {
  if (date === today) {
    return "Aujourd’hui";
  }

  if (date === addDays(today, 1)) {
    return "Demain";
  }

  return date === addDays(today, -1) ? "Hier" : null;
}

/** "Demain · 10:10 – 11:05", "mar. 12 janv. · 10:10 – 11:05" */
export function lessonWhen(
  lesson: { date: string; startsAt: string | null; endsAt: string | null },
  today = todayInParis(),
) {
  const day = nearDay(lesson.date, today) ?? formatShortDay(lesson.date);
  const range = formatTimeRange(lesson.startsAt, lesson.endsAt);

  return range === "" ? day : `${day} · ${range}`;
}
