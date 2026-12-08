import { useQuery } from "@tanstack/react-query";

import { Page } from "@/web/lib/screen/page";
import { PageTabs } from "@/web/lib/screen/page-tabs";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";

import { dashboardQuery } from "./dashboard-query";
import type { DashboardTab } from "./dashboard-search";
import { DashboardToDo } from "./dashboard-to-do";
import { DashboardTrends } from "./dashboard-trends";
import { DashboardWeek } from "./dashboard-week";

type TeamDashboardPageProps = {
  tab: DashboardTab | undefined;
  onTabChange: (tab: DashboardTab) => void;
};

/** The day's work: what to handle, the week's lessons and the trends. */
export function TeamDashboardPage({ tab = "a-traiter", onTabChange }: TeamDashboardPageProps) {
  const dashboard = useQuery(dashboardQuery);
  const overview = dashboard.data;

  return (
    <Page title="Tableau de bord">
      {dashboard.isPending && <LoadingRows count={8} />}
      {dashboard.isError && (
        <ErrorState error={dashboard.error} onRetry={() => void dashboard.refetch()} />
      )}
      {overview && (
        <>
          <PageTabs
            onChange={onTabChange}
            tabs={[
              {
                value: "a-traiter",
                label: "À traiter",
                count:
                  overview.roomPending.length + overview.alerts.length + overview.unanswered.length,
              },
              { value: "semaine", label: "Cette semaine" },
              { value: "tendances", label: "Tendances" },
            ]}
            value={tab}
          />
          {tab === "a-traiter" && <DashboardToDo overview={overview} />}
          {tab === "semaine" && <DashboardWeek overview={overview} />}
          {tab === "tendances" && <DashboardTrends overview={overview} />}
        </>
      )}
    </Page>
  );
}
