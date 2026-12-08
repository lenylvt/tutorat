import { createFileRoute } from "@tanstack/react-router";

import { RoomPage } from "@/web/features/rooms";
import { roomSearchSchema } from "@/web/features/rooms/room-search";

export const Route = createFileRoute("/_app/equipe/_gestion/salles/$roomId")({
  validateSearch: roomSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const { roomId } = Route.useParams();
  const { onglet } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <RoomPage
      onTabChange={(next) => void navigate({ search: { onglet: next }, replace: true })}
      roomId={roomId}
      tab={onglet}
    />
  );
}
