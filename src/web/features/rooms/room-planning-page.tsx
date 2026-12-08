import { useQuery } from "@tanstack/react-query";
import { CalendarOffIcon, ChevronLeftIcon, ChevronRightIcon, DoorOpenIcon } from "lucide-react";
import { useState } from "react";

import { addDays } from "@/shared/calendar/iso-date";
import { formatShortDay } from "@/web/lib/format";
import { Page } from "@/web/lib/screen/page";
import { PageTabs } from "@/web/lib/screen/page-tabs";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { todayInParis } from "@/web/lib/today";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";
import { Input } from "@/web/lib/ui/input";

import { MoveDialog } from "./move-dialog";
import { PlanningGrid } from "./planning-grid";
import type { PlanningSearch } from "./planning-search";
import { roomPlanningQuery } from "./room-queries";
import type { RoomPlanning } from "./room-queries";
import { useMoveLesson } from "./use-move-lesson";

const nameOrder = new Intl.Collator("fr", { numeric: true });

function seatsIn(lessons: RoomPlanning["lessons"]) {
  return lessons.reduce(
    (total, lesson) => total + lesson.students.filter((student) => !student.isCancelled).length + 1,
    0,
  );
}

/** Rooms with too many people on at least one period of the day. */
function countFullRooms(planning: RoomPlanning) {
  return planning.rooms.filter((room) =>
    planning.periods.some((period) => {
      const here = planning.lessons.filter(
        (lesson) =>
          lesson.roomId === room.id &&
          lesson.periodNumber <= period.number &&
          period.number < lesson.periodNumber + lesson.periodCount,
      );

      return seatsIn(here) > room.capacity;
    }),
  ).length;
}

type RoomPlanningPageProps = {
  search: PlanningSearch;
  onSearchChange: (search: PlanningSearch) => void;
};

/** One day of the rooms in use: move lessons by drag and drop, or by tapping a card. */
export function RoomPlanningPage({ search, onSearchChange }: RoomPlanningPageProps) {
  const [today] = useState(todayInParis);
  const date = search.date ?? today;
  const tab = search.onglet ?? "occupees";
  const planning = useQuery(roomPlanningQuery(date));
  const move = useMoveLesson(date);
  const [opened, setOpened] = useState<RoomPlanning["lessons"][number] | null>(null);
  const data = planning.data;

  const sortedRooms = (data?.rooms ?? []).toSorted(
    (left, right) =>
      Number(right.isDefault) - Number(left.isDefault) || nameOrder.compare(left.name, right.name),
  );

  // The default room always shows: it is where new lessons land first.
  const usedRooms = sortedRooms.filter(
    (room) => room.isDefault || data?.lessons.some((lesson) => lesson.roomId === room.id),
  );

  const unplaced =
    data?.lessons.filter(
      (lesson) => lesson.roomId === null || !data.rooms.some((room) => room.id === lesson.roomId),
    ).length ?? 0;

  const fullRooms = data ? countFullRooms(data) : 0;
  const setDate = (next: string) => onSearchChange({ ...search, date: next });

  return (
    <Page
      actions={
        <div className="flex items-center gap-1">
          <Button
            aria-label="Jour précédent"
            onClick={() => setDate(addDays(date, -1))}
            size="icon"
            variant="outline"
          >
            <ChevronLeftIcon aria-hidden="true" />
          </Button>
          <Input
            aria-label="Jour affiché"
            className="w-40"
            onChange={(event) => event.target.value !== "" && setDate(event.target.value)}
            type="date"
            value={date}
          />
          <Button
            aria-label="Jour suivant"
            onClick={() => setDate(addDays(date, 1))}
            size="icon"
            variant="outline"
          >
            <ChevronRightIcon aria-hidden="true" />
          </Button>
          {date !== today && (
            <Button onClick={() => setDate(today)} variant="ghost">
              Aujourd’hui
            </Button>
          )}
        </div>
      }
      description="Où a lieu chaque séance du jour. Glissez une séance vers une autre case, ou touchez-la pour choisir une salle et une heure. Le tuteur et les élèves sont prévenus."
      title="Planning des salles"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium first-letter:uppercase">{formatShortDay(date)}</span>
        {data?.week && <Badge variant="outline">Semaine {data.week}</Badge>}
        {data && data.periods.length > 0 && (
          <span className="text-muted-foreground text-sm tabular-nums">
            {data.lessons.length} séance{data.lessons.length > 1 ? "s" : ""}
          </span>
        )}
        {unplaced > 0 && <Badge variant="warning">{unplaced} à placer</Badge>}
        {fullRooms > 0 && (
          <Badge variant="warning">
            {fullRooms} salle{fullRooms > 1 ? "s" : ""} trop pleine{fullRooms > 1 ? "s" : ""}
          </Badge>
        )}
      </div>
      {planning.isPending && <LoadingRows count={6} />}
      {planning.isError && (
        <ErrorState error={planning.error} onRetry={() => void planning.refetch()} />
      )}
      {data && data.periods.length === 0 && (
        <EmptyState
          description="Pas d’heure de cours ce jour-là. Choisissez un autre jour, ou complétez les horaires dans Calendrier."
          icon={CalendarOffIcon}
          title="Pas de cours"
        />
      )}
      {data && data.periods.length > 0 && (
        <>
          <PageTabs
            onChange={(onglet) => onSearchChange({ ...search, onglet })}
            tabs={[
              { value: "occupees", label: "Salles occupées", count: usedRooms.length },
              { value: "toutes", label: "Toutes les salles", count: sortedRooms.length },
            ]}
            value={tab}
          />
          {sortedRooms.length === 0 ? (
            <EmptyState
              description="Ouvrez au moins une salle dans Salles pour placer les séances."
              icon={DoorOpenIcon}
              title="Aucune salle ouverte"
            />
          ) : (
            <PlanningGrid
              onDrop={(placement) => move.mutate(placement)}
              onOpen={setOpened}
              planning={data}
              rooms={tab === "occupees" ? usedRooms : sortedRooms}
            />
          )}
          <MoveDialog
            lesson={opened}
            onClose={() => setOpened(null)}
            onMove={(placement) => move.mutate(placement)}
            planning={data}
          />
        </>
      )}
    </Page>
  );
}
