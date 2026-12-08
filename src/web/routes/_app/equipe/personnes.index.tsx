import { createFileRoute } from "@tanstack/react-router";

import { PeoplePage } from "@/web/features/people";
import { peopleFiltersSchema } from "@/web/features/people/directory/people-filters";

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
