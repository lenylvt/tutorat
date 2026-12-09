import { createFileRoute } from "@tanstack/react-router";

import { GroupPage } from "@/web/features/groups";
import { groupQuery } from "@/web/features/groups/group-queries";

export const Route = createFileRoute("/_app/groupes/$groupId")({
  // Not awaited: the page opens at once on what is cached; a preload starts the requests early.
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(groupQuery(params.groupId));
  },
  component: RouteComponent,
});

function RouteComponent() {
  const { groupId } = Route.useParams();

  return <GroupPage groupId={groupId} />;
}
