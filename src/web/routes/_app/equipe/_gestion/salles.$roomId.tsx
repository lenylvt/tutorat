import { createFileRoute } from "@tanstack/react-router";

import { RoomPage } from "@/web/features/rooms";

export const Route = createFileRoute("/_app/equipe/_gestion/salles/$roomId")({
  component: RouteComponent,
});

function RouteComponent() {
  const { roomId } = Route.useParams();

  return <RoomPage roomId={roomId} />;
}
