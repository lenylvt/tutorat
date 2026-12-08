import { createFileRoute } from "@tanstack/react-router";

import { ClassesPage } from "@/web/features/catalog";
import { classesSearchSchema } from "@/web/features/catalog/classes-search";

export const Route = createFileRoute("/_app/equipe/_gestion/classes")({
  validateSearch: classesSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <ClassesPage
      onSearchChange={(next) => void navigate({ search: next, replace: true })}
      search={search}
    />
  );
}
