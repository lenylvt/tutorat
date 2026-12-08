import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CalendarIcon } from "lucide-react";

import { useViewer } from "@/web/features/session";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { Segmented } from "@/web/lib/controls/segmented";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Button } from "@/web/lib/ui/button";

import { myLessonsQuery } from "./lesson-queries";
import { LessonRow } from "./lesson-row";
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

  return (
    <Page title="Mes séances">
      <Segmented label="Période" onChange={onTabChange} options={TABS} value={tab} />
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
      {lessons.data && lessons.data.length > 0 && (
        <Section isFlush title={scope === "upcoming" ? "À venir" : "Passées"}>
          {lessons.data.map((lesson) => (
            <LessonRow key={lesson.id} lesson={lesson} />
          ))}
        </Section>
      )}
    </Page>
  );
}
