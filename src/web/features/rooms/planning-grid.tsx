import { useState } from "react";

import { formatClock } from "@/shared/calendar/format-day";
import { cn } from "@/web/lib/cn";
import { formatCount, formatCountOf } from "@/web/lib/format";
import { Badge } from "@/web/lib/ui/badge";

import { LESSON_TYPE, LessonChip } from "./lesson-chip";
import { lessonsDuring, seatCount } from "./room-load";
import type { RoomPlanning } from "./room-queries";
import type { Placement } from "./use-move-lesson";

type PlanningGridProps = {
  planning: RoomPlanning;
  /** The columns: on most days only the rooms in use, so the grid stays readable. */
  rooms: RoomPlanning["rooms"];
  onOpen: (lesson: RoomPlanning["lessons"][number]) => void;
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
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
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
                    {formatCountOf(room.capacity, "place")}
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

                  const here = lessonsDuring(planning, room.id, period.number);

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
                            {formatCount(seats)} / {formatCount(room.capacity)}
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
