import { matchesText } from "@/web/lib/matches-text";

import type { ConversationSummary } from "../message-queries";
import type { ConversationFilter } from "../messages-search";

type Filterable = Pick<
  ConversationSummary,
  "type" | "title" | "lastMessage" | "isUnread" | "participants"
>;

export function isInFilter(conversation: Filterable, filter: ConversationFilter) {
  if (filter === "all") {
    return true;
  }

  return filter === "unread" ? conversation.isUnread : conversation.type === filter;
}

/** The search looks at the title, the last message and everyone in the conversation. */
export function matchesConversation(conversation: Filterable, text: string) {
  return matchesText(
    text,
    conversation.title,
    conversation.lastMessage,
    ...conversation.participants.map((person) => person.name),
  );
}
