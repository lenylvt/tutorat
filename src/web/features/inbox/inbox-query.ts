import { queryOptions } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

async function fetchInbox() {
  return call(api.api.requests.inbox.$get());
}

/** What a tutor can take: questions to answer by chat, and lesson requests grouped by slot. */
export const inboxQuery = queryOptions({ queryKey: ["requests", "inbox"], queryFn: fetchInbox });

type Inbox = Awaited<ReturnType<typeof fetchInbox>>;

export type InboxCard = Inbox["cards"][number];

export type InboxQuestion = Inbox["questions"][number];

/** How many things wait for the tutor, for the home page and the menu. */
export function inboxCount(inbox: Inbox | undefined) {
  return (inbox?.questions.length ?? 0) + (inbox?.cards.length ?? 0);
}

/** Drops answered requests and questions, and the cards left empty. */
export function withoutRequests(inbox: Inbox | undefined, requestIds: ReadonlySet<string>) {
  if (!inbox) {
    return inbox;
  }

  return {
    questions: inbox.questions.filter((question) => !requestIds.has(question.id)),
    cards: inbox.cards
      .map((card) => ({
        ...card,
        requests: card.requests.filter((request) => !requestIds.has(request.id)),
      }))
      .filter((card) => card.requests.length > 0),
  };
}
