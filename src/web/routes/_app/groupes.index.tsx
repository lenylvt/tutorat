import { createFileRoute } from "@tanstack/react-router";

import { GroupsPage } from "@/web/features/groups";
import { myGroupsQuery } from "@/web/features/groups/group-queries";

export const Route = createFileRoute("/_app/groupes/")({
  // Not awaited: the page opens at once on what is cached; a preload starts the requests early.
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(myGroupsQuery);
  },
  component: GroupsPage,
});
