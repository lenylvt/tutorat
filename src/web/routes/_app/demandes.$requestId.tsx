import { createFileRoute } from "@tanstack/react-router";

import { RequestPage } from "@/web/features/requests";

export const Route = createFileRoute("/_app/demandes/$requestId")({ component: RouteComponent });

function RouteComponent() {
  const { requestId } = Route.useParams();

  return <RequestPage requestId={requestId} />;
}
