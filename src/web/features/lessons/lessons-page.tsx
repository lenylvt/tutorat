import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CalendarIcon } from "@/web/lib/icons";
import { useState } from "react";

import { weekOf } from "@/shared/calendar/school-week";
import { useSchool, useViewer } from "@/web/features/session";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { Toolbar } from "@/web/lib/screen/toolbar";
import { Segmented } from "@/web/lib/controls/segmented";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { todayInParis } from "@/web/lib/today";
import { Button } from "@/web/lib/ui/button";

import { CancelTodayButton } from "./cancel-today-button";
import { myLessonsQuery } from "./lesson-queries";
import { LessonRow } from "./lesson-row";
import { lessonWeeks } from "./lesson-weeks";
import type { LessonsTab } from "./lessons-search";

const TABS = [
  { value: "a-venir", label: "À venir" },
  { value: "passees", label: "Passées" },
] as const;

type LessonsPageProps = { tab?: LessonsTab; onTabChange: (next: LessonsTab) => void };

export function LessonsPage({ tab = "a-venir", onTabChange }: LessonsPageProps) {
  const viewer = useViewer();
  const scope = tab === "passees" ? "past" : "upcoming";
  const lessons = useQuery(myLessonsQuery(scope));
  const canAsk = viewer.roles.includes("student");
  const school = useSchool();
  const calendar = school.year ? { ...school.year, holidays: school.holidays } : null;
  const [today] = useState(todayInParis);

  return (
    <Page title="Mes séances">
      {/* Under the tabs: what only one tab offers never moves the tabs when it comes and goes. */}
      <Toolbar>
        <Segmented label="Période" onChange={onTabChange} options={TABS} value={tab} />
        {scope === "upcoming" && lessons.data && (
          <div className="flex empty:hidden sm:ms-auto max-sm:*:grow">
            <CancelTodayButton lessons={lessons.data} />
          </div>
        )}
      </Toolbar>
      {lessons.isPending && <LoadingRows count={4} />}
      {lessons.isError && (
        <ErrorState error={lessons.error} onRetry={() => void lessons.refetch()} />
      )}
      {lessons.data?.length === 0 && (
        <EmptyState
          action={
            canAsk && scope === "upcoming" ? (
              <Button render={<Link to="/aide" />}>Demander de l’aide</Button>
            ) : undefined
          }
          description={
            scope === "upcoming"
              ? "Vos prochaines séances apparaîtront ici."
              : "Vos séances passées apparaîtront ici."
          }
          icon={CalendarIcon}
          title={scope === "upcoming" ? "Aucune séance prévue" : "Aucune séance passée"}
        />
      )}
      {lessons.data &&
        lessonWeeks(lessons.data, today).map((week) => {
          // Lessons fall on school days, so any of them tells the week's letter.
          const firstDay = week.lessons[0]?.date;
          const letter = calendar && firstDay ? weekOf(firstDay, calendar) : null;

          return (
            <Section
              description={letter ? `Semaine ${letter}` : undefined}
              isFlush
              key={week.monday}
              title={week.title}
            >
              {week.lessons.map((lesson) => (
                <LessonRow key={lesson.id} lesson={lesson} />
              ))}
            </Section>
          );
        })}
    </Page>
  );
}
