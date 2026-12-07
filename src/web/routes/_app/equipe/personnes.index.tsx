import { createFileRoute } from "@tanstack/react-router";

import { PeoplePage, peopleFiltersSchema } from "@/web/features/people";

export const Route = createFileRoute("/_app/equipe/personnes/")({
  validateSearch: peopleFiltersSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const filters = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <PeoplePage
      filters={filters}
      onFiltersChange={(next) => void navigate({ search: next, replace: true })}
    />
  );
}
