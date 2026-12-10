import { createFileRoute } from "@tanstack/react-router";

import { MessagesPage } from "@/web/features/messages";
import { conversationsQuery } from "@/web/features/messages/message-queries";
import { messagesSearchSchema } from "@/web/features/messages/messages-search";

export const Route = createFileRoute("/_app/messages/")({
  validateSearch: messagesSearchSchema,
  // Not awaited: the page opens at once on what is cached; a preload starts the requests early.
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(conversationsQuery);
  },
  component: RouteComponent,
});

function RouteComponent() {
  const { filtre } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <MessagesPage
      filter={filtre ?? "all"}
      onFilterChange={(next) =>
        void navigate({ search: next === "all" ? {} : { filtre: next }, replace: true })
      }
    />
  );
}
