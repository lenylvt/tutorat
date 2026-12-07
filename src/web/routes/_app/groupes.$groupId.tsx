import { createFileRoute } from "@tanstack/react-router";

import { GroupPage } from "@/web/features/groups";

export const Route = createFileRoute("/_app/groupes/$groupId")({ component: RouteComponent });

function RouteComponent() {
  const { groupId } = Route.useParams();

  return <GroupPage groupId={groupId} />;
}
