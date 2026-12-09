import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { LessonTimeline, myLessonsQuery } from "@/web/features/lessons";
import { useSchool } from "@/web/features/session";
import { CalendarDaysIcon } from "@/web/lib/icons";
import { Page } from "@/web/lib/screen/page";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Button } from "@/web/lib/ui/button";

/** The tutor's coming lessons, week by week, only the days that have one. */
export function PlanningPage() {
  const school = useSchool();
  const calendar = school.year ? { ...school.year, holidays: school.holidays } : null;
  const lessons = useQuery(myLessonsQuery("upcoming"));
  const hasLessons = lessons.data?.some((lesson) => lesson.status !== "cancelled") ?? false;

  return (
    <Page title="Mon planning">
      {lessons.isPending && <LoadingRows count={5} />}
      {lessons.isError && (
        <ErrorState error={lessons.error} onRetry={() => void lessons.refetch()} />
      )}
      {lessons.data &&
        (hasLessons ? (
          <LessonTimeline calendar={calendar} lessons={lessons.data} />
        ) : (
          <EmptyState
            action={<Button render={<Link to="/dispos" />}>Mettre à jour mes dispos</Button>}
            description="Vos séances apparaîtront ici dès qu’un élève en réserve une. Des dispos à jour vous en apportent."
            icon={CalendarDaysIcon}
            title="Aucune séance prévue"
          />
        ))}
    </Page>
  );
}
