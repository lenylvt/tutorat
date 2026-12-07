import { createFileRoute } from "@tanstack/react-router";

import { SchoolPage, schoolSearchSchema } from "@/web/features/admin";

export const Route = createFileRoute("/_app/equipe/_gestion/etablissement")({
  validateSearch: schoolSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <SchoolPage
      onSearchChange={(next) => void navigate({ search: next, replace: true })}
      search={search}
    />
  );
}
