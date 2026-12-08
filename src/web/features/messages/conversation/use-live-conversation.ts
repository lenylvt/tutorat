import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { z } from "zod";

import { openLiveSocket } from "@/web/lib/open-live-socket";

import { conversationQuery } from "../message-queries";

const liveEventSchema = z.object({ type: z.literal("message") });

function isMessageEvent(text: string) {
  try {
    return liveEventSchema.safeParse(JSON.parse(text)).success;
  } catch {
    return false;
  }
}

/**
 * Keeps a conversation open on its WebSocket: each new message re-reads the thread from the API,
 * which stays the single source of what a message looks like. The list of conversations follows
 * through the person's live channel.
 */
export function useLiveConversation(conversationId: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const refresh = () => void queryClient.invalidateQueries(conversationQuery(conversationId));

    return openLiveSocket(`/api/conversations/${conversationId}/live`, {
      onMessage: (text) => {
        if (isMessageEvent(text)) {
          refresh();
        }
      },
      onOpen: refresh,
    });
  }, [conversationId, queryClient]);
}
