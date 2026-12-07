import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { LessonRow } from "@/web/features/lessons";
import { ChapterLink, PersonLink } from "@/web/features/links";
import { useSession } from "@/web/features/session";
import { formatAgo, formatCount } from "@/web/lib/format";
import { KeyFigures } from "@/web/lib/screen/key-figures";
import { Page } from "@/web/lib/screen/page";
import { PageTabs } from "@/web/lib/screen/page-tabs";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Button } from "@/web/lib/ui/button";

import { AlertRow } from "./alert-row";
import type { DashboardTab } from "./dashboard-search";
import { dashboardQuery } from "./dashboard-query";
import type { Dashboard } from "./dashboard-query";

function Empty({ children }: { children: string }) {
  return <p className="px-4 py-3 text-muted-foreground">{children}</p>;
}

function ToDo({ data }: { data: Dashboard }) {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Section isFlush title="Alertes">
        {data.alerts.length === 0 && <Empty>Rien à traiter.</Empty>}
        {data.alerts.map((alert) => (
          <AlertRow alert={alert} key={alert.id} />
        ))}
      </Section>
      <Section
        action={
          <Button
            render={<Link search={{ onglet: "demandes", statut: "open" }} to="/equipe/activite" />}
            size="sm"
            variant="ghost"
          >
            Toutes les demandes
          </Button>
        }
        description="Les demandes encore sans tuteur, les plus anciennes en premier."
        isFlush
        title="Demandes sans tuteur"
      >
        {data.unanswered.length === 0 && <Empty>Toutes les demandes ont trouvé un tuteur.</Empty>}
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
    </div>
  );
}

function Week({ data }: { data: Dashboard }) {
  return (
    <Section
      action={
        <Button
          render={<Link search={{ onglet: "seances" }} to="/equipe/activite" />}
          size="sm"
          variant="ghost"
        >
          Toutes les séances
        </Button>
      }
      isFlush
      title="Séances de la semaine"
    >
      {data.weekLessons.length === 0 && <Empty>Aucune séance cette semaine.</Empty>}
      {data.weekLessons.map((lesson) => (
        <LessonRow key={lesson.id} lesson={lesson} />
      ))}
    </Section>
  );
}

function Trends({ data }: { data: Dashboard }) {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Section description="Sur les 30 derniers jours." isFlush title="Chapitres les plus demandés">
        {data.topChapters.length === 0 && <Empty>Pas encore de demande.</Empty>}
        {data.topChapters.map((chapter) => (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5" key={chapter.id}>
            <span className="min-w-0 truncate">
              {chapter.subjectName} · <ChapterLink id={chapter.id} title={chapter.title} />
            </span>
            <span className="text-muted-foreground tabular-nums">{formatCount(chapter.total)}</span>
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
            <span className="text-muted-foreground tabular-nums">{formatCount(tutor.total)}</span>
          </div>
        ))}
      </Section>
    </div>
  );
}

type TeamDashboardPageProps = {
  tab: DashboardTab | undefined;
  onTabChange: (tab: DashboardTab) => void;
};

/** The day's work: the key figures, then what to handle, the week's lessons and the trends. */
export function TeamDashboardPage({ tab = "a-traiter", onTabChange }: TeamDashboardPageProps) {
  const { features } = useSession();
  const dashboard = useQuery(dashboardQuery);
  const data = dashboard.data;

  return (
    <Page title="Tableau de bord">
      {dashboard.isPending && <LoadingRows count={8} />}
      {dashboard.isError && (
        <ErrorState error={dashboard.error} onRetry={() => void dashboard.refetch()} />
      )}
      {data && (
        <>
          <KeyFigures
            figures={[
              { label: "Alertes", value: data.alerts.length },
              { label: "Demandes sans tuteur", value: data.unanswered.length },
              { label: "Séances cette semaine", value: data.weekLessons.length },
              ...(features.reports
                ? [{ label: "Signalements ouverts", value: data.openReports }]
                : [{ label: "Tuteurs actifs", value: data.topTutors.length }]),
            ]}
          />
          <PageTabs
            onChange={onTabChange}
            tabs={[
              {
                value: "a-traiter",
                label: "À traiter",
                count: data.alerts.length + data.unanswered.length,
              },
              { value: "semaine", label: "Cette semaine" },
              { value: "tendances", label: "Tendances" },
            ]}
            value={tab}
          />
          {tab === "a-traiter" && <ToDo data={data} />}
          {tab === "semaine" && <Week data={data} />}
          {tab === "tendances" && <Trends data={data} />}
        </>
      )}
    </Page>
  );
}
