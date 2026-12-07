import { formatShortDay, formatTimeRange } from "@/web/lib/format";

/** "mar. 12 janv. · 10:10 – 11:05" */
export function lessonWhen(lesson: {
  date: string;
  startsAt: string | null;
  endsAt: string | null;
}) {
  const range = formatTimeRange(lesson.startsAt, lesson.endsAt);

  return range === "" ? formatShortDay(lesson.date) : `${formatShortDay(lesson.date)} · ${range}`;
}
