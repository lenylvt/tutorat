import { createFileRoute } from "@tanstack/react-router";

import { InboxPage } from "@/web/features/inbox";
import { inboxQuery } from "@/web/features/inbox/inbox-query";

export const Route = createFileRoute("/_app/demandes-recues")({
  // Not awaited: the page opens at once on what is cached; a preload starts the requests early.
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(inboxQuery);
  },
  component: InboxPage,
});
