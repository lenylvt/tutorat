import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { z } from "zod";

import type { messageSchema } from "@/shared/conversations";
import { api } from "@/web/lib/api";
import { call, isNetworkFailure } from "@/web/lib/api-call";
import { toastError } from "@/web/lib/toast-error";

import { conversationQuery, conversationsQuery } from "../message-queries";

type NewMessage = z.infer<typeof messageSchema>;

const MAX_RETRY_DELAY_MS = 8000;

export function sendMessageKey(conversationId: string) {
  return ["send-message", conversationId] as const;
}

/**
 * Until the server has it, the thread draws the message from this mutation's state
 * (`usePendingMessages`), so a refetch meanwhile cannot drop it. A message that cannot leave waits
 * for the network and goes by itself; only a refusal from the server gives up.
 */
export function useSendMessage(conversationId: string) {
  const queryClient = useQueryClient();

  const send = useMutation({
    mutationKey: sendMessageKey(conversationId),
    mutationFn: async (message: NewMessage) =>
      call(
        api.api.conversations[":id"].messages.$post({
          param: { id: conversationId },
          json: message,
        }),
      ),
    retry: (_failureCount, error) => isNetworkFailure(error),
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, MAX_RETRY_DELAY_MS),
    onError: (error, message) => {
      toastError(error, () => send.mutate(message));
    },
    // Awaited by the mutation: it stays pending until the server's copy is in the thread.
    onSettled: async () =>
      Promise.all([
        queryClient.invalidateQueries(conversationQuery(conversationId)),
        queryClient.invalidateQueries({ queryKey: conversationsQuery.queryKey, exact: true }),
      ]),
  });

  return send;
}
