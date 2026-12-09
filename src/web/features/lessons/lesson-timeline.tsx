import { useState } from "react";

import { weekOf } from "@/shared/calendar/school-week";
import type { SchoolCalendar } from "@/shared/calendar/school-week";
import { WeekNavigator } from "@/web/lib/controls/week-navigator";
import { formatCountOf } from "@/web/lib/format";
import { todayInParis } from "@/web/lib/today";

import type { LessonCard } from "./lesson-queries";
import { lessonWeeks } from "./lesson-weeks";
import { TimelineDay } from "./timeline-day";

type LessonTimelineProps = {
  /** Any order; cancelled lessons are left out. */
  lessons: ReadonlyArray<LessonCard>;
  /** Names the weeks A or B; null outside a school year. */
  calendar: SchoolCalendar | null;
};

/**
 * Lessons one week at a time, in the week navigator of the slot picker, each day a timeline of
 * its lessons. Only weeks and days that have a lesson are offered: an empty day tells nothing.
 */
export function LessonTimeline({ lessons, calendar }: LessonTimelineProps) {
  const today = todayInParis();
  const [pickedWeek, setPickedWeek] = useState<string | null>(null);

  const weeks = lessonWeeks(
    lessons
      .filter((lesson) => lesson.status !== "cancelled")
      .toSorted(
        (left, right) =>
          left.date.localeCompare(right.date) ||
          (left.startsAt ?? "").localeCompare(right.startsAt ?? ""),
      ),
    today,
  );

  const week = weeks.find((candidate) => candidate.monday === pickedWeek) ?? weeks[0];

  if (week === undefined) {
    return null;
  }

  const days = [...new Set(week.lessons.map((lesson) => lesson.date))];
  const firstDay = days[0];
  // Lessons fall on school days, so any of them tells the week's letter.
  const letter = calendar && firstDay ? weekOf(firstDay, calendar) : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <WeekNavigator
          label={letter ? `${week.title} · Semaine ${letter}` : week.title}
          onChange={setPickedWeek}
          value={week.monday}
          weeks={weeks.map((candidate) => candidate.monday)}
        />
        <span className="text-muted-foreground text-sm tabular-nums" role="status">
          {formatCountOf(week.lessons.length, "séance")}
        </span>
      </div>
      <div className="flex flex-col divide-y rounded-xl border bg-card">
        {days.map((date) => (
          <TimelineDay
            date={date}
            key={date}
            lessons={week.lessons.filter((lesson) => lesson.date === date)}
            today={today}
          />
        ))}
      </div>
    </div>
  );
}
