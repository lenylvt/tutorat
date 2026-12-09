import { createFileRoute } from "@tanstack/react-router";

import { TeamDashboardPage } from "@/web/features/team";
import { dashboardSearchSchema } from "@/web/features/team/dashboard/dashboard-search";
import { dashboardQuery } from "@/web/features/team/dashboard/dashboard-query";

export const Route = createFileRoute("/_app/equipe/")({
  validateSearch: dashboardSearchSchema,
  // Not awaited: the page opens at once on what is cached; a preload starts the requests early.
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(dashboardQuery);
  },
  component: RouteComponent,
});

function RouteComponent() {
  const { onglet } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <TeamDashboardPage
      onTabChange={(next) => void navigate({ search: { onglet: next }, replace: true })}
      tab={onglet}
    />
  );
}
