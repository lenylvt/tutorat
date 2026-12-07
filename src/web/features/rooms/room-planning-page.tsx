import { useQuery } from "@tanstack/react-query";
import { CalendarOffIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useState } from "react";

import { addDays } from "@/shared/calendar/iso-date";
import { formatShortDay } from "@/web/lib/format";
import { Page } from "@/web/lib/screen/page";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { todayInParis } from "@/web/lib/today";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";
import { Input } from "@/web/lib/ui/input";

import { MoveDialog } from "./move-dialog";
import { PlanningGrid } from "./planning-grid";
import { roomPlanningQuery } from "./room-queries";
import type { RoomPlanning } from "./room-queries";
import { useMoveLesson } from "./use-move-lesson";

type RoomPlanningPageProps = { date: string | undefined; onDateChange: (date: string) => void };

/** One day of every room: move lessons by drag and drop, or by tapping a card on a phone. */
export function RoomPlanningPage({ date: requestedDate, onDateChange }: RoomPlanningPageProps) {
  const [today] = useState(todayInParis);
  const date = requestedDate ?? today;
  const planning = useQuery(roomPlanningQuery(date));
  const move = useMoveLesson(date);
  const [opened, setOpened] = useState<RoomPlanning["lessons"][number] | null>(null);

  return (
    <Page
      actions={
        <div className="flex items-center gap-1">
          <Button
            aria-label="Jour précédent"
            onClick={() => onDateChange(addDays(date, -1))}
            size="icon"
            variant="outline"
          >
            <ChevronLeftIcon aria-hidden="true" />
          </Button>
          <Input
            aria-label="Jour affiché"
            className="w-40"
            onChange={(event) => event.target.value !== "" && onDateChange(event.target.value)}
            type="date"
            value={date}
          />
          <Button
            aria-label="Jour suivant"
            onClick={() => onDateChange(addDays(date, 1))}
            size="icon"
            variant="outline"
          >
            <ChevronRightIcon aria-hidden="true" />
          </Button>
          {date !== today && (
            <Button onClick={() => onDateChange(today)} variant="ghost">
              Aujourd’hui
            </Button>
          )}
        </div>
      }
      description="Glissez une séance vers une autre salle ou une autre heure. Le tuteur et les élèves sont prévenus."
      title="Planning des salles"
    >
      <div className="flex items-center gap-2">
        <span className="font-medium capitalize">{formatShortDay(date)}</span>
        {planning.data?.week && <Badge variant="outline">Semaine {planning.data.week}</Badge>}
      </div>
      {planning.isPending && <LoadingRows count={6} />}
      {planning.isError && (
        <ErrorState error={planning.error} onRetry={() => void planning.refetch()} />
      )}
      {planning.data && planning.data.periods.length === 0 && (
        <EmptyState
          description="Pas d’heure de cours ce jour-là. Choisissez un autre jour, ou complétez les horaires dans Établissement, onglet Calendrier."
          icon={CalendarOffIcon}
          title="Pas de cours"
        />
      )}
      {planning.data && planning.data.periods.length > 0 && (
        <>
          <PlanningGrid
            onDrop={(placement) => move.mutate(placement)}
            onOpen={setOpened}
            planning={planning.data}
          />
          <MoveDialog
            lesson={opened}
            onClose={() => setOpened(null)}
            onMove={(placement) => move.mutate(placement)}
            planning={planning.data}
          />
        </>
      )}
    </Page>
  );
}
