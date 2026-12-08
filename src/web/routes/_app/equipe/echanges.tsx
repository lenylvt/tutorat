import { createFileRoute } from "@tanstack/react-router";

import { ExchangesPage } from "@/web/features/team";
import { exchangesSearchSchema } from "@/web/features/team/exchanges-search";

export const Route = createFileRoute("/_app/equipe/echanges")({
  validateSearch: exchangesSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <ExchangesPage
      onSearchChange={(next) => void navigate({ search: next, replace: true })}
      search={search}
    />
  );
}
