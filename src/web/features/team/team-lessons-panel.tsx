import { useQuery } from "@tanstack/react-query";
import { ChevronLeftIcon, ChevronRightIcon } from "@/web/lib/icons";

import { addDays, mondayOf } from "@/shared/calendar/iso-date";
import { OPEN_HOURS_NAME } from "@/shared/open-hours-name";
import { ActForPickerDialog } from "@/web/features/act-for";
import { LessonRow } from "@/web/features/lessons";
import { PlanLessonDialog } from "@/web/features/team-booking";
import { formatCountOf, formatShortDay } from "@/web/lib/format";
import { matchesText } from "@/web/lib/matches-text";
import { Panel } from "@/web/lib/screen/panel";
import { SearchInput } from "@/web/lib/controls/search-input";
import { Section } from "@/web/lib/screen/section";
import { Segmented } from "@/web/lib/controls/segmented";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { todayInParis } from "@/web/lib/today";
import { Button } from "@/web/lib/ui/button";
import { VirtualRows } from "@/web/lib/screen/virtual-rows";

import { ExportLessonsButton } from "./export-lessons-button";
import { teamLessonsQuery } from "./team-queries";

const STATUSES = [
  { value: "all", label: "Toutes" },
  { value: "scheduled", label: "Prévues" },
  { value: "cancelled", label: "Annulées" },
] as const;

type LessonStatus = "scheduled" | "cancelled";

type TeamLessonsPanelProps = {
  week: string | undefined;
  onWeekChange: (week: string) => void;
  status: LessonStatus | undefined;
  onStatusChange: (status: LessonStatus | undefined) => void;
  text: string;
  onTextChange: (text: string) => void;
};

/** Every lesson of a week, filterable by text and status, all three kept in the URL. */
export function TeamLessonsPanel({
  week,
  onWeekChange,
  status,
  onStatusChange,
  text,
  onTextChange,
}: TeamLessonsPanelProps) {
  const monday = mondayOf(week ?? todayInParis());
  const lessons = useQuery(teamLessonsQuery(monday, addDays(monday, 6)));

  const shown =
    lessons.data?.filter(
      (lesson) =>
        (status === undefined || lesson.status === status) &&
        matchesText(
          text,
          lesson.subjectName,
          lesson.chapterTitle,
          lesson.groupName,
          lesson.tutor.name,
          lesson.roomName,
          ...lesson.students.map((student) => student.name),
        ),
    ) ?? [];

  return (
    <Panel
      actions={
        <div className="flex items-center gap-1">
          <Button
            aria-label="Semaine précédente"
            onClick={() => onWeekChange(addDays(monday, -7))}
            size="icon"
            variant="outline"
          >
            <ChevronLeftIcon aria-hidden="true" />
          </Button>
          <Button onClick={() => onWeekChange(mondayOf(todayInParis()))} variant="outline">
            Cette semaine
          </Button>
          <Button
            aria-label="Semaine suivante"
            onClick={() => onWeekChange(addDays(monday, 7))}
            size="icon"
            variant="outline"
          >
            <ChevronRightIcon aria-hidden="true" />
          </Button>
        </div>
      }
      heading={`Semaine du ${formatShortDay(monday)}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <PlanLessonDialog />
        <ActForPickerDialog
          description="Choisissez le prof : sa page de création s’ouvre, et vous la remplissez pour lui."
          label={`Nouvelles ${OPEN_HOURS_NAME}`}
          path="/open-hours/nouvelle"
          role="tutor"
        />
        <SearchInput label="Matière, tuteur, élève, salle" onChange={onTextChange} value={text} />
        <Segmented
          className="grow"
          label="Statut"
          onChange={(next) => onStatusChange(next === "all" ? undefined : next)}
          options={STATUSES}
          value={status ?? "all"}
        />
      </div>
      {lessons.isPending && <LoadingRows count={6} />}
      {lessons.isError && (
        <ErrorState error={lessons.error} onRetry={() => void lessons.refetch()} />
      )}
      {lessons.data && (
        <Section
          action={<ExportLessonsButton lessons={shown} monday={monday} />}
          isFlush
          title={formatCountOf(shown.length, "séance")}
        >
          {shown.length === 0 && (
            <p className="px-4 py-3 text-muted-foreground">Aucune séance ne correspond.</p>
          )}
          <VirtualRows
            className="divide-y"
            renderRow={(lesson) => <LessonRow lesson={lesson} />}
            rowKey={(lesson) => lesson.id}
            rows={shown}
          />
        </Section>
      )}
    </Panel>
  );
}
