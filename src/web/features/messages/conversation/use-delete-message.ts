import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";

import { conversationQuery } from "../message-queries";

/** The team removes a message: it shows as deleted at once, and comes back if refused. */
export function useDeleteMessage(conversationId: string) {
  const query = conversationQuery(conversationId);

  return useOptimisticMutation({
    queryKey: query.queryKey,
    mutationFn: async (messageId: string) =>
      call(
        api.api.conversations[":id"].messages[":messageId"].$delete({
          param: { id: conversationId, messageId },
        }),
      ),
    apply: (current, messageId) => ({
      ...current,
      messages: current.messages.map((message) =>
        message.id === messageId
          ? { ...message, deletedAt: new Date().toISOString(), body: "", files: [] }
          : message,
      ),
    }),
    invalidate: [query.queryKey],
  });
}
