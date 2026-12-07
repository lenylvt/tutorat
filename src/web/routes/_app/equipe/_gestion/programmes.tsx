import { createFileRoute } from "@tanstack/react-router";

import { ProgrammesPage, programmesSearchSchema } from "@/web/features/catalog";

export const Route = createFileRoute("/_app/equipe/_gestion/programmes")({
  validateSearch: programmesSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <ProgrammesPage
      onSearchChange={(next) => void navigate({ search: next, replace: true })}
      search={search}
    />
  );
}
