import { createFileRoute } from "@tanstack/react-router";

import { MessagesPage } from "@/web/features/messages";
import { conversationsQuery } from "@/web/features/messages/message-queries";

export const Route = createFileRoute("/_app/messages/")({
  // Not awaited: the page opens at once on what is cached; a preload starts the requests early.
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(conversationsQuery);
  },
  component: MessagesPage,
});
