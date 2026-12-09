import { createFileRoute } from "@tanstack/react-router";

import { PeoplePage } from "@/web/features/people";
import { peopleFiltersSchema } from "@/web/features/people/directory/people-filters";
import { peopleQuery } from "@/web/features/people/people-queries";

export const Route = createFileRoute("/_app/equipe/personnes/")({
  validateSearch: peopleFiltersSchema,
  // Not awaited: the page opens at once on what is cached; a preload starts the requests early.
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(peopleQuery);
  },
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
