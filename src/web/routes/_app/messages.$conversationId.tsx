import { createFileRoute } from "@tanstack/react-router";

import { ConversationPage } from "@/web/features/messages";
import { conversationQuery } from "@/web/features/messages/message-queries";

export const Route = createFileRoute("/_app/messages/$conversationId")({
  // Not awaited: the page opens at once on what is cached; a preload starts the requests early.
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(conversationQuery(params.conversationId));
  },
  component: RouteComponent,
});

function RouteComponent() {
  const { conversationId } = Route.useParams();

  return <ConversationPage conversationId={conversationId} />;
}
