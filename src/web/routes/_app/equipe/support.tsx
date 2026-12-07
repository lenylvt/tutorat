import { createFileRoute } from "@tanstack/react-router";

import { TeamConversationsPage } from "@/web/features/team";

export const Route = createFileRoute("/_app/equipe/support")({ component: RouteComponent });

function RouteComponent() {
  return <TeamConversationsPage isSupportInbox />;
}
