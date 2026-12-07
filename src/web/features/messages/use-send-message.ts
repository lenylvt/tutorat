import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { z } from "zod";
import { pendingId } from "@/web/lib/pending-id";

import type { messageSchema } from "@/shared/conversations";
import { useViewer } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError } from "@/web/lib/toast-error";

import { conversationQuery, conversationsQuery } from "./message-queries";
import type { ChatMessage } from "./message-queries";

type NewMessage = z.infer<typeof messageSchema>;

/** The message shows in the thread at once; the server's copy replaces it. */
export function useSendMessage(conversationId: string) {
  const queryClient = useQueryClient();
  const viewer = useViewer();
  const query = conversationQuery(conversationId);

  const send = useMutation({
    mutationFn: async (message: NewMessage) =>
      call(
        api.api.conversations[":id"].messages.$post({
          param: { id: conversationId },
          json: message,
        }),
      ),
    onMutate: async (message) => {
      await queryClient.cancelQueries(query);

      const previous = queryClient.getQueryData(query.queryKey);

      const optimistic: ChatMessage = {
        id: pendingId(),
        conversationId,
        authorId: viewer.id,
        authorName: viewer.name,
        body: message.body,
        isFromTeam: false,
        linkType: message.linkType,
        linkId: message.linkId,
        deletedAt: null,
        createdAt: new Date().toISOString(),
        files: [],
      };

      queryClient.setQueryData(query.queryKey, (current) =>
        current ? { ...current, messages: [...current.messages, optimistic] } : current,
      );

      return { previous };
    },
    onError: (error, message, context) => {
      queryClient.setQueryData(query.queryKey, context?.previous);

      toastError(error, () => send.mutate(message));
    },
    onSettled: async () => {
      await queryClient.invalidateQueries(query);

      await queryClient.invalidateQueries({ queryKey: conversationsQuery.queryKey, exact: true });
    },
  });

  return send;
}
