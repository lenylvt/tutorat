import { createFileRoute } from "@tanstack/react-router";

import { ConversationPage } from "@/web/features/messages";

export const Route = createFileRoute("/_app/messages/$conversationId")({
  component: RouteComponent,
});

function RouteComponent() {
  const { conversationId } = Route.useParams();

  return <ConversationPage conversationId={conversationId} />;
}
