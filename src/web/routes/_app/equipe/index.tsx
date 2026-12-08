import { createFileRoute } from "@tanstack/react-router";

import { TeamDashboardPage } from "@/web/features/team";
import { dashboardSearchSchema } from "@/web/features/team/dashboard/dashboard-search";

export const Route = createFileRoute("/_app/equipe/")({
  validateSearch: dashboardSearchSchema,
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
