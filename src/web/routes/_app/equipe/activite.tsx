import { createFileRoute } from "@tanstack/react-router";

import { ActivityPage } from "@/web/features/team";
import { activitySearchSchema } from "@/web/features/team/activity-search";

export const Route = createFileRoute("/_app/equipe/activite")({
  validateSearch: activitySearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <ActivityPage
      onSearchChange={(next) => void navigate({ search: next, replace: true })}
      search={search}
    />
  );
}
