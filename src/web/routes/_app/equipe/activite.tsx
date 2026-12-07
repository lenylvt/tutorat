import { createFileRoute } from "@tanstack/react-router";

import { ActivityPage, activitySearchSchema } from "@/web/features/team";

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
