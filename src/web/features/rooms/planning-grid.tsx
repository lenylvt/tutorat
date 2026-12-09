import { useState } from "react";

import { formatClock } from "@/shared/calendar/format-day";
import { cn } from "@/web/lib/cn";
import { formatCount, formatCountOf } from "@/web/lib/format";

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
          <span className="text-sm">
            <span className="font-medium">{formatCountOf(unplaced.length, "séance")} à placer</span>
            <span className="text-muted-foreground">
              {" "}
              · glissez-la dans une case, ou touchez-la pour choisir
            </span>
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
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-max border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 w-24 border-b bg-card p-3 text-left font-normal text-muted-foreground">
                Heure
              </th>
              {rooms.map((room) => (
                <th className="min-w-52 border-b border-l p-3 text-left font-medium" key={room.id}>
                  <span className="block truncate">{room.name}</span>
                  <span className="block font-normal text-muted-foreground text-xs tabular-nums">
                    {formatCountOf(room.capacity, "place")}
                    {room.isDefault && " · par défaut"}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {planning.periods.map((period, index) => (
              <tr key={period.number}>
                <td
                  className={cn(
                    "sticky left-0 z-10 bg-card p-3 align-top tabular-nums",
                    index > 0 && "border-t",
                  )}
                >
                  <span className="block font-medium">{formatClock(period.startsAt)}</span>
                  <span className="block text-muted-foreground text-xs">
                    {formatClock(period.endsAt)}
                  </span>
                </td>
                {rooms.map((room) => {
                  const key = `${room.id}-${period.number}`;

                  const here = lessonsDuring(planning, room.id, period.number);

                  const seats = seatCount(here);
                  const isFull = seats > room.capacity;
                  const isOver = overCell === key;

                  return (
                    <td
                      className={cn(
                        "border-l p-1.5 align-top transition-colors",
                        index > 0 && "border-t",
                        isFull && "bg-warning/8",
                        isOver && "bg-accent",
                      )}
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
                      <div
                        className={cn(
                          "flex min-h-16 flex-col gap-1.5 rounded-lg p-0.5",
                          isOver && "outline-2 outline-ring outline-dashed",
                        )}
                      >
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
                          <span
                            className={cn(
                              "px-1 text-xs tabular-nums",
                              isFull
                                ? "font-medium text-warning-foreground"
                                : "text-muted-foreground",
                            )}
                          >
                            {formatCount(seats)} / {formatCount(room.capacity)} places
                            {isFull && " · trop plein"}
                          </span>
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
