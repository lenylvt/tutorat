import { createFileRoute } from "@tanstack/react-router";

import { PersonPage } from "@/web/features/people";

export const Route = createFileRoute("/_app/equipe/personnes/$userId")({
  component: RouteComponent,
});

function RouteComponent() {
  const { userId } = Route.useParams();

  return <PersonPage userId={userId} />;
}
