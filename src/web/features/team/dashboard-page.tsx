import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { LessonRow } from "@/web/features/lessons";
import { ChapterLink, PersonLink } from "@/web/features/links";
import { formatAgo, formatCount } from "@/web/lib/format";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Button } from "@/web/lib/ui/button";

import { AlertRow } from "./alert-row";
import { dashboardQuery } from "./team-queries";

function Empty({ children }: { children: string }) {
  return <p className="px-4 py-3 text-muted-foreground">{children}</p>;
}

/** The week at a glance: alerts first, then requests left without a tutor, lessons and trends. */
export function TeamDashboardPage() {
  const dashboard = useQuery(dashboardQuery);
  const data = dashboard.data;

  return (
    <Page title="Tableau de bord">
      {dashboard.isPending && <LoadingRows count={8} />}
      {dashboard.isError && (
        <ErrorState error={dashboard.error} onRetry={() => void dashboard.refetch()} />
      )}
      {data && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Section
            action={
              data.openReports > 0 ? (
                <Button render={<Link to="/equipe/signalements" />} size="sm" variant="ghost">
                  {formatCount(data.openReports)} signalement{data.openReports > 1 ? "s" : ""}{" "}
                  ouvert{data.openReports > 1 ? "s" : ""}
                </Button>
              ) : undefined
            }
            isFlush
            title="Alertes"
          >
            {data.alerts.length === 0 && <Empty>Rien à traiter.</Empty>}
            {data.alerts.map((alert) => (
              <AlertRow alert={alert} key={alert.id} />
            ))}
          </Section>
          <Section isFlush title="Demandes sans tuteur">
            {data.unanswered.length === 0 && (
              <Empty>Toutes les demandes ont trouvé un tuteur.</Empty>
            )}
            {data.unanswered.map((request) => (
              <div className="flex flex-col gap-0.5 px-4 py-3" key={request.id}>
                <span>
                  <PersonLink id={request.studentId} name={request.studentName} />
                  {request.classCode && (
                    <span className="text-muted-foreground"> ({request.classCode})</span>
                  )}
                </span>
                <span className="text-muted-foreground text-sm">
                  {request.subjectName} ·{" "}
                  <ChapterLink id={request.chapterId} title={request.chapterTitle} /> ·{" "}
                  {formatAgo(request.createdAt)}
                </span>
              </div>
            ))}
          </Section>
          <Section
            action={
              <Button render={<Link to="/equipe/seances" />} size="sm" variant="ghost">
                Toutes les séances
              </Button>
            }
            className="lg:col-span-2"
            isFlush
            title="Séances de la semaine"
          >
            {data.weekLessons.length === 0 && <Empty>Aucune séance cette semaine.</Empty>}
            {data.weekLessons.map((lesson) => (
              <LessonRow key={lesson.id} lesson={lesson} />
            ))}
          </Section>
          <Section
            description="Sur les 30 derniers jours."
            isFlush
            title="Chapitres les plus demandés"
          >
            {data.topChapters.length === 0 && <Empty>Pas encore de demande.</Empty>}
            {data.topChapters.map((chapter) => (
              <div className="flex items-center justify-between gap-3 px-4 py-2.5" key={chapter.id}>
                <span className="min-w-0 truncate">
                  {chapter.subjectName} · <ChapterLink id={chapter.id} title={chapter.title} />
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {formatCount(chapter.total)}
                </span>
              </div>
            ))}
          </Section>
          <Section
            description="Séances prévues sur les 30 derniers jours."
            isFlush
            title="Tuteurs les plus actifs"
          >
            {data.topTutors.length === 0 && <Empty>Pas encore de séance.</Empty>}
            {data.topTutors.map((tutor) => (
              <div className="flex items-center justify-between gap-3 px-4 py-2.5" key={tutor.id}>
                <PersonLink id={tutor.id} name={tutor.name} />
                <span className="text-muted-foreground tabular-nums">
                  {formatCount(tutor.total)}
                </span>
              </div>
            ))}
          </Section>
        </div>
      )}
    </Page>
  );
}
