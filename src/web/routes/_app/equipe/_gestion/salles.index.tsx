import { createFileRoute } from "@tanstack/react-router";

import { RoomsPage } from "@/web/features/rooms";
import { roomsSearchSchema } from "@/web/features/rooms/rooms-search";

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
