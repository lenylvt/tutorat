import { formatDay } from "../../../../shared/calendar/format-day";
import { formatPeriod } from "../../../../shared/calendar/format-period";
import { dayOfWeek } from "../../../../shared/calendar/iso-date";
import type { SchoolCalendarData } from "../../../lib/schedule/school-calendar";

type LessonTime = { date: string; periodNumber: number };

/** "Chapitre · lundi 3 mars, 10 h 10 – 11 h 05", the line every lesson notification starts with. */
export function describeLesson(
  calendar: SchoolCalendarData,
  lesson: LessonTime,
  chapterTitle: string | null,
) {
  const when = `${formatDay(lesson.date)}, ${formatPeriod(calendar.periods, lesson.periodNumber, dayOfWeek(lesson.date))}`;

  return chapterTitle === null ? when : `${chapterTitle} · ${when}`;
}
