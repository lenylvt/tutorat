import { formatClock } from "@/shared/calendar/format-day";
import { formatCountOf } from "@/web/lib/format";
import { Badge } from "@/web/lib/ui/badge";

import type { RoomPlanning } from "./room-queries";

type Lesson = RoomPlanning["lessons"][number];

/** The drag data type of a lesson card, so cells only accept lessons. */
export const LESSON_TYPE = "application/x-tutorat-lesson";

type LessonChipProps = {
  lesson: Lesson;
  periods: RoomPlanning["periods"];
  onOpen: () => void;
};

/** A lesson in the planning: drag it to another cell, or tap it to choose where it goes. */
export function LessonChip({ lesson, periods, onOpen }: LessonChipProps) {
  const first = periods.find((period) => period.number === lesson.periodNumber);

  const last = periods.find(
    (period) => period.number === lesson.periodNumber + lesson.periodCount - 1,
  );

  return (
    <button
      className="flex w-full cursor-grab flex-col items-start rounded-md border bg-card px-2 py-1.5 text-left text-xs shadow-xs/5 focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing"
      draggable
      onClick={onOpen}
      onDragStart={(event) => {
        event.dataTransfer.setData(LESSON_TYPE, lesson.id);

        event.dataTransfer.effectAllowed = "move";
      }}
      type="button"
    >
      <span className="font-medium">{lesson.subjectName}</span>
      {lesson.isRoomPending && <Badge variant="info">Salle en attente</Badge>}
      <span className="text-muted-foreground">
        {lesson.tutor.name} ·{" "}
        {formatCountOf(lesson.students.filter((student) => !student.isCancelled).length, "élève")}
        {first && last ? ` · ${formatClock(first.startsAt)} – ${formatClock(last.endsAt)}` : ""}
      </span>
    </button>
  );
}
