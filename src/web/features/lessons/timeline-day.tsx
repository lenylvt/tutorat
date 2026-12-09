import { formatCountOf } from "@/web/lib/format";
import { dayName } from "@/web/lib/calendar/lesson-when";

import type { LessonCard } from "./lesson-queries";
import { TimelineLesson } from "./timeline-lesson";

/** A day of the week that has lessons: its name, how many, and the lessons in time order. */
export function TimelineDay({
  date,
  lessons,
  today,
}: {
  date: string;
  lessons: ReadonlyArray<LessonCard>;
  today: string;
}) {
  const name = dayName(date, today);

  return (
    <section aria-label={name} className="flex flex-col gap-1 px-2 py-3">
      <h2 className="flex items-baseline justify-between gap-2 px-2 font-medium first-letter:uppercase">
        {name}
        <span className="font-normal text-muted-foreground text-sm tabular-nums">
          {formatCountOf(lessons.length, "séance")}
        </span>
      </h2>
      <ol className="flex flex-col">
        {lessons.map((lesson) => (
          <TimelineLesson key={lesson.id} lesson={lesson} />
        ))}
      </ol>
    </section>
  );
}
