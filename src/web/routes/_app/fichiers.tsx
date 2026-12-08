import { createFileRoute } from "@tanstack/react-router";

import { FilesPage } from "@/web/features/files";
import { filesSearchSchema } from "@/web/features/files/files-search";

export const Route = createFileRoute("/_app/fichiers")({
  validateSearch: filesSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <FilesPage
      onSearchChange={(next) => void navigate({ search: next, replace: true })}
      search={search}
    />
  );
}
