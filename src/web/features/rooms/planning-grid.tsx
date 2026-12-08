import { useState } from "react";

import { formatClock } from "@/shared/calendar/format-day";

import { cn } from "@/web/lib/cn";
import { Badge } from "@/web/lib/ui/badge";

import type { RoomPlanning } from "./room-queries";
import type { Placement } from "./use-move-lesson";

type Lesson = RoomPlanning["lessons"][number];

const LESSON_TYPE = "application/x-tutorat-lesson";

function seatCount(lessons: Array<Lesson>) {
  return lessons.reduce(
    (total, lesson) => total + lesson.students.filter((student) => !student.isCancelled).length + 1,
    0,
  );
}

type LessonChipProps = {
  lesson: Lesson;
  periods: RoomPlanning["periods"];
  onOpen: () => void;
};

function LessonChip({ lesson, periods, onOpen }: LessonChipProps) {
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
      <span className="text-muted-foreground">
        {lesson.tutor.name} · {lesson.students.filter((student) => !student.isCancelled).length}{" "}
        élève(s)
        {first && last ? ` · ${formatClock(first.startsAt)} – ${formatClock(last.endsAt)}` : ""}
      </span>
    </button>
  );
}

type PlanningGridProps = {
  planning: RoomPlanning;
  /** The columns: on most days only the rooms in use, so the grid stays readable. */
  rooms: RoomPlanning["rooms"];
  onOpen: (lesson: Lesson) => void;
  onDrop: (placement: Placement) => void;
};

/** Rooms across, the day's periods down: drag a lesson card to another cell to move it. */
export function PlanningGrid({ planning, rooms, onOpen, onDrop }: PlanningGridProps) {
  const [overCell, setOverCell] = useState<string | null>(null);

  const unplaced = planning.lessons.filter(
    (lesson) => lesson.roomId === null || !planning.rooms.some((room) => room.id === lesson.roomId),
  );

  return (
    <div className="flex flex-col gap-4">
      {unplaced.length > 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning/8 p-3">
          <span className="font-medium text-sm">
            À placer ({unplaced.length}) · touchez une séance pour lui choisir une salle
          </span>
          <div className="grid gap-2 sm:grid-cols-3">
            {unplaced.map((lesson) => (
              <LessonChip
                key={lesson.id}
                lesson={lesson}
                onOpen={() => onOpen(lesson)}
                periods={planning.periods}
              />
            ))}
          </div>
        </div>
      )}
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full min-w-max border-collapse text-sm">
          <thead>
            <tr className="bg-muted/50">
              <th className="sticky left-0 w-20 bg-muted p-2 text-left font-normal text-muted-foreground">
                Heure
              </th>
              {rooms.map((room) => (
                <th className="min-w-44 border-l p-2 text-left font-medium" key={room.id}>
                  {room.name}
                  <span className="block font-normal text-muted-foreground text-xs tabular-nums">
                    {room.capacity} places
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {planning.periods.map((period) => (
              <tr className="border-t" key={period.number}>
                <td className="sticky left-0 bg-background p-2 align-top tabular-nums">
                  <span className="font-medium">{formatClock(period.startsAt)}</span>
                  <span className="block text-muted-foreground text-xs">
                    {formatClock(period.endsAt)}
                  </span>
                </td>
                {rooms.map((room) => {
                  const key = `${room.id}-${period.number}`;

                  const here = planning.lessons.filter(
                    (lesson) =>
                      lesson.roomId === room.id &&
                      lesson.periodNumber <= period.number &&
                      period.number < lesson.periodNumber + lesson.periodCount,
                  );

                  const seats = seatCount(here);
                  const isFull = seats > room.capacity;

                  return (
                    <td
                      className={cn("border-l p-1.5 align-top", overCell === key && "bg-accent")}
                      key={room.id}
                      onDragLeave={() => setOverCell(null)}
                      onDragOver={(event) => {
                        if (event.dataTransfer.types.includes(LESSON_TYPE)) {
                          event.preventDefault();

                          setOverCell(key);
                        }
                      }}
                      onDrop={(event) => {
                        event.preventDefault();

                        setOverCell(null);

                        const lessonId = event.dataTransfer.getData(LESSON_TYPE);

                        if (lessonId !== "") {
                          onDrop({ lessonId, roomId: room.id, periodNumber: period.number });
                        }
                      }}
                    >
                      <div className="flex min-h-14 flex-col gap-1.5">
                        {here
                          .filter((lesson) => lesson.periodNumber === period.number)
                          .map((lesson) => (
                            <LessonChip
                              key={lesson.id}
                              lesson={lesson}
                              onOpen={() => onOpen(lesson)}
                              periods={planning.periods}
                            />
                          ))}
                        {here.length > 0 && (
                          <Badge
                            className="self-start tabular-nums"
                            variant={isFull ? "warning" : "outline"}
                          >
                            {seats} / {room.capacity}
                            {isFull ? " · trop plein" : ""}
                          </Badge>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
