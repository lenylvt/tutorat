import { createFileRoute } from "@tanstack/react-router";

import { TeamDashboardPage, dashboardSearchSchema } from "@/web/features/team";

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
