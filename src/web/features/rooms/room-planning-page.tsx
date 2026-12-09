import { useQuery } from "@tanstack/react-query";
import { CalendarOffIcon, DoorOpenIcon } from "@/web/lib/icons";
import { useState } from "react";

import { DayNavigator } from "@/web/lib/controls/day-navigator";
import { formatCount, formatCountOf } from "@/web/lib/format";
import { Page } from "@/web/lib/screen/page";
import { PageTabs } from "@/web/lib/screen/page-tabs";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { todayInParis } from "@/web/lib/today";
import { Badge } from "@/web/lib/ui/badge";

import { MoveDialog } from "./move-dialog";
import { PlanningGrid } from "./planning-grid";
import type { PlanningSearch } from "./planning-search";
import { countFullRooms } from "./room-load";
import { roomPlanningQuery } from "./room-queries";
import type { RoomPlanning } from "./room-queries";
import { sortRooms } from "./sort-rooms";
import { useMoveLesson } from "./use-move-lesson";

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
  const day = planning.data;

  const sortedRooms = sortRooms(day?.rooms ?? []);

  // The default room always shows: it is where new lessons land first.
  const usedRooms = sortedRooms.filter(
    (room) => room.isDefault || day?.lessons.some((lesson) => lesson.roomId === room.id),
  );

  const unplaced =
    day?.lessons.filter(
      (lesson) => lesson.roomId === null || !day.rooms.some((room) => room.id === lesson.roomId),
    ).length ?? 0;

  const fullRooms = day ? countFullRooms(day) : 0;
  const setDate = (next: string) => onSearchChange({ ...search, date: next });

  return (
    <Page
      actions={<DayNavigator onChange={setDate} today={today} value={date} />}
      hint="Où a lieu chaque séance du jour. Glissez une séance vers une autre case, ou touchez-la pour choisir une salle et une heure. Le tuteur et les élèves sont prévenus."
      title="Planning des salles"
    >
      <div className="flex flex-wrap items-center gap-2">
        {day?.week && <Badge variant="outline">Semaine {day.week}</Badge>}
        {day && day.periods.length > 0 && (
          <span className="text-muted-foreground text-sm tabular-nums">
            {formatCountOf(day.lessons.length, "séance")}
          </span>
        )}
        {unplaced > 0 && <Badge variant="warning">{formatCount(unplaced)} à placer</Badge>}
        {fullRooms > 0 && (
          <Badge variant="warning">
            {formatCountOf(fullRooms, "salle trop pleine", "salles trop pleines")}
          </Badge>
        )}
      </div>
      {planning.isPending && <LoadingRows count={6} />}
      {planning.isError && (
        <ErrorState error={planning.error} onRetry={() => void planning.refetch()} />
      )}
      {day && day.periods.length === 0 && (
        <EmptyState
          description="Pas d’heure de cours ce jour-là. Choisissez un autre jour, ou complétez les horaires dans Calendrier."
          icon={CalendarOffIcon}
          title="Pas de cours"
        />
      )}
      {day && day.periods.length > 0 && (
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
              planning={day}
              rooms={tab === "occupees" ? usedRooms : sortedRooms}
            />
          )}
          <MoveDialog
            lesson={opened}
            onClose={() => setOpened(null)}
            onMove={(placement) => move.mutate(placement)}
            planning={day}
          />
        </>
      )}
    </Page>
  );
}
