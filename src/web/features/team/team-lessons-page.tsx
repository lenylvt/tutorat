import { useQuery } from "@tanstack/react-query";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useState } from "react";

import { addDays, mondayOf } from "@/shared/calendar/iso-date";
import { LessonRow } from "@/web/features/lessons";
import { formatShortDay } from "@/web/lib/format";
import { matchesText } from "@/web/lib/matches-text";
import { Page } from "@/web/lib/screen/page";
import { SearchInput } from "@/web/lib/controls/search-input";
import { Section } from "@/web/lib/screen/section";
import { Segmented } from "@/web/lib/controls/segmented";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { todayInParis } from "@/web/lib/today";
import { Button } from "@/web/lib/ui/button";
import { VirtualRows } from "@/web/lib/screen/virtual-rows";

import { teamLessonsQuery } from "./team-queries";

const STATUSES = [
  { value: "all", label: "Toutes" },
  { value: "scheduled", label: "Prévues" },
  { value: "cancelled", label: "Annulées" },
] as const;

type TeamLessonsPageProps = { week: string | undefined; onWeekChange: (week: string) => void };

/** Every lesson of a week, filterable by text and status. */
export function TeamLessonsPage({ week, onWeekChange }: TeamLessonsPageProps) {
  const monday = mondayOf(week ?? todayInParis());
  const lessons = useQuery(teamLessonsQuery(monday, addDays(monday, 6)));
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"all" | "scheduled" | "cancelled">("all");

  const shown =
    lessons.data?.filter(
      (lesson) =>
        (status === "all" || lesson.status === status) &&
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
    <Page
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
      description={`Semaine du ${formatShortDay(monday)}`}
      title="Séances"
    >
      <div className="flex flex-wrap gap-3">
        <SearchInput
          className="max-w-sm"
          label="Matière, tuteur, élève, salle"
          onChange={setText}
          value={text}
        />
        <Segmented label="Statut" onChange={setStatus} options={STATUSES} value={status} />
      </div>
      {lessons.isPending && <LoadingRows count={6} />}
      {lessons.isError && (
        <ErrorState error={lessons.error} onRetry={() => void lessons.refetch()} />
      )}
      {lessons.data && (
        <Section isFlush title={`${shown.length} séance${shown.length > 1 ? "s" : ""}`}>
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
    </Page>
  );
}
