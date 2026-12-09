import { formatClock } from "@/shared/calendar/format-day";
import { OPEN_HOURS_NAME } from "@/shared/open-hours-name";
import { cn } from "@/web/lib/cn";
import { formatCountOf } from "@/web/lib/format";

import type { RoomPlanning } from "./room-queries";

type Lesson = RoomPlanning["lessons"][number];

/** The drag data type of a lesson card, so cells only accept lessons. */
export const LESSON_TYPE = "application/x-tutorat-lesson";

type LessonChipProps = {
  lesson: Lesson;
  periods: RoomPlanning["periods"];
  onOpen: () => void;
};

/**
 * A lesson in the planning: what, when, who, in three lines. Drag it to another cell, or tap it to
 * choose where it goes; a lesson still waiting for its room carries an info edge.
 */
export function LessonChip({ lesson, periods, onOpen }: LessonChipProps) {
  const first = periods.find((period) => period.number === lesson.periodNumber);

  const last = periods.find(
    (period) => period.number === lesson.periodNumber + lesson.periodCount - 1,
  );

  const present = lesson.students.filter((student) => !student.isCancelled).length;

  const topic =
    lesson.groupName ?? lesson.chapterTitle ?? (lesson.openHour ? OPEN_HOURS_NAME : null);

  return (
    <button
      aria-label={`${lesson.subjectName}, ${lesson.tutor.name} : déplacer`}
      className={cn(
        "flex w-full cursor-grab flex-col items-start gap-0.5 rounded-lg border border-s-4 bg-card px-2.5 py-2 text-left shadow-xs/5 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing",
        lesson.isRoomPending ? "border-s-info" : "border-s-primary",
      )}
      draggable
      onClick={onOpen}
      onDragStart={(event) => {
        event.dataTransfer.setData(LESSON_TYPE, lesson.id);

        event.dataTransfer.effectAllowed = "move";
      }}
      type="button"
    >
      <span className="flex w-full items-baseline justify-between gap-2">
        <span className="truncate font-medium">{lesson.subjectName}</span>
        {first && last && (
          <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
            {formatClock(first.startsAt)} – {formatClock(last.endsAt)}
          </span>
        )}
      </span>
      {topic && <span className="w-full truncate text-muted-foreground text-xs">{topic}</span>}
      <span className="w-full truncate text-xs">
        {lesson.tutor.name} ·{" "}
        <span className="tabular-nums">{formatCountOf(present, "élève")}</span>
        {lesson.isRoomPending && <span className="text-muted-foreground"> · salle en attente</span>}
      </span>
    </button>
  );
}
