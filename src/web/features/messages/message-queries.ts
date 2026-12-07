import { queryOptions } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

async function fetchConversations() {
  return call(api.api.conversations.$get());
}

async function fetchConversation(id: string) {
  return call(api.api.conversations[":id"].$get({ param: { id } }));
}

async function fetchChatRequests() {
  return call(api.api["chat-requests"].$get());
}

export const conversationsQuery = queryOptions({
  queryKey: ["conversations"],
  queryFn: fetchConversations,
});

export const conversationQuery = (id: string) =>
  queryOptions({ queryKey: ["conversations", id], queryFn: async () => fetchConversation(id) });

export const chatRequestsQuery = queryOptions({
  queryKey: ["chat-requests"],
  queryFn: fetchChatRequests,
});

export type ConversationSummary = Awaited<ReturnType<typeof fetchConversations>>[number];

export type Conversation = Awaited<ReturnType<typeof fetchConversation>>;

export type ChatMessage = Conversation["messages"][number];
