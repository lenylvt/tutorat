import { createFileRoute } from "@tanstack/react-router";

import { FilesPage } from "@/web/features/files";
import { filesSearchSchema } from "@/web/features/files/files-search";
import { libraryQuery } from "@/web/features/files/files-query";

export const Route = createFileRoute("/_app/fichiers")({
  validateSearch: filesSearchSchema,
  // Not awaited: the page opens at once on what is cached; a preload starts the requests early.
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(libraryQuery);
  },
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
