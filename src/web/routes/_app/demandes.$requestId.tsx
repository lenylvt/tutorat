import { createFileRoute } from "@tanstack/react-router";

import { RequestPage } from "@/web/features/requests";
import { myRequestsQuery } from "@/web/features/requests/request-queries";

export const Route = createFileRoute("/_app/demandes/$requestId")({
  // Not awaited: the page opens at once on what is cached; a preload starts the requests early.
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(myRequestsQuery);
  },
  component: RouteComponent,
});

function RouteComponent() {
  const { requestId } = Route.useParams();

  return <RequestPage requestId={requestId} />;
}
