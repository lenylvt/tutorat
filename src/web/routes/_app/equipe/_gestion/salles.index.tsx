import { createFileRoute } from "@tanstack/react-router";

import { RoomsPage, roomsSearchSchema } from "@/web/features/rooms";

export const Route = createFileRoute("/_app/equipe/_gestion/salles/")({
  validateSearch: roomsSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <RoomsPage
      onSearchChange={(next) => void navigate({ search: next, replace: true })}
      search={search}
    />
  );
}
