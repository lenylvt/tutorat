import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { OPEN_HOURS_NAME } from "@/shared/open-hours-name";
import { ActForPickerDialog } from "@/web/features/act-for";
import { LessonRow } from "@/web/features/lessons";
import { PlanLessonDialog } from "@/web/features/team-booking";
import { DayNavigator } from "@/web/lib/controls/day-navigator";
import { SearchInput } from "@/web/lib/controls/search-input";
import { Segmented } from "@/web/lib/controls/segmented";
import { formatCountOf, formatTimeRange } from "@/web/lib/format";
import { LayoutGridIcon } from "@/web/lib/icons";
import { matchesText } from "@/web/lib/matches-text";
import { Panel } from "@/web/lib/screen/panel";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { todayInParis } from "@/web/lib/today";
import { Button } from "@/web/lib/ui/button";

import { ExportLessonsButton } from "./export-lessons-button";
import { teamLessonsQuery } from "./team-queries";
import type { TeamLesson } from "./team-queries";

const STATUSES = [
  { value: "all", label: "Toutes" },
  { value: "scheduled", label: "Prévues" },
  { value: "cancelled", label: "Annulées" },
] as const;

type LessonStatus = "scheduled" | "cancelled";

/** The day's lessons under one heading per start time, in the order of the bell schedule. */
function byStartTime(lessons: ReadonlyArray<TeamLesson>) {
  const groups = new Map<string, Array<TeamLesson>>();

  for (const lesson of lessons) {
    const label = formatTimeRange(lesson.startsAt, lesson.endsAt) || `Heure ${lesson.periodNumber}`;

    groups.set(label, [...(groups.get(label) ?? []), lesson]);
  }

  return [...groups];
}

type TeamLessonsPanelProps = {
  date: string | undefined;
  onDateChange: (date: string) => void;
  status: LessonStatus | undefined;
  onStatusChange: (status: LessonStatus | undefined) => void;
  text: string;
  onTextChange: (text: string) => void;
};

/** Every lesson of a day, like the room planning, filterable by text and status, all in the URL. */
export function TeamLessonsPanel({
  date,
  onDateChange,
  status,
  onStatusChange,
  text,
  onTextChange,
}: TeamLessonsPanelProps) {
  const [today] = useState(todayInParis);
  const day = date ?? today;
  const lessons = useQuery(teamLessonsQuery(day, day));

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
        <div className="flex flex-wrap items-center gap-2">
          <DayNavigator onChange={onDateChange} today={today} value={day} />
          <Button render={<Link search={{ date: day }} to="/equipe/planning" />} variant="outline">
            <LayoutGridIcon aria-hidden="true" />
            Planning des salles
          </Button>
        </div>
      }
      heading="Séances du jour"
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
      {lessons.data && shown.length === 0 && (
        <Section isFlush title="Aucune séance">
          <p className="px-4 py-3 text-muted-foreground">
            {lessons.data.length === 0
              ? "Rien de prévu ce jour-là. Changez de jour, ou prévoyez une séance."
              : "Aucune séance ne correspond à la recherche."}
          </p>
        </Section>
      )}
      {shown.length > 0 && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground tabular-nums">
              {formatCountOf(shown.length, "séance")}
            </span>
            <ExportLessonsButton date={day} lessons={shown} />
          </div>
          {byStartTime(shown).map(([time, atThatTime]) => (
            <Section isFlush key={time} title={time}>
              <div className="divide-y">
                {atThatTime.map((lesson) => (
                  <LessonRow key={lesson.id} lesson={lesson} />
                ))}
              </div>
            </Section>
          ))}
        </div>
      )}
    </Panel>
  );
}
