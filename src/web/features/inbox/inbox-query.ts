import { queryOptions } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

async function fetchInbox() {
  return call(api.api.requests.inbox.$get());
}

/** Open requests a tutor can take, grouped by chapter and slot. */
export const inboxQuery = queryOptions({
  queryKey: ["requests", "inbox"],
  queryFn: fetchInbox,
  refetchInterval: 60_000,
});

export type InboxCard = Awaited<ReturnType<typeof fetchInbox>>[number];

/** Drops answered requests from every card, and the cards left empty. */
export function withoutRequests(
  cards: ReadonlyArray<InboxCard> | undefined,
  requestIds: ReadonlySet<string>,
) {
  return cards
    ?.map((card) => ({
      ...card,
      requests: card.requests.filter((request) => !requestIds.has(request.id)),
    }))
    .filter((card) => card.requests.length > 0);
}
