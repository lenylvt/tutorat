import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { roomEventSchema } from "@/shared/conversations";
import { useViewer } from "@/web/features/session";
import { openLiveSocket } from "@/web/lib/open-live-socket";

import { conversationQuery } from "../message-queries";

function parseRoomEvent(text: string) {
  try {
    const event = roomEventSchema.safeParse(JSON.parse(text));

    return event.success ? event.data : null;
  } catch {
    return null;
  }
}

/**
 * Keeps a conversation open on its WebSocket: each new message, or the other person reading,
 * re-reads the thread from the API, which stays the single source of what a message looks like.
 * The list of conversations follows through the person's live channel.
 */
export function useLiveConversation(conversationId: string) {
  const queryClient = useQueryClient();
  const viewer = useViewer();

  useEffect(() => {
    const refresh = () => void queryClient.invalidateQueries(conversationQuery(conversationId));

    return openLiveSocket(`/api/conversations/${conversationId}/live`, {
      onMessage: (text) => {
        const event = parseRoomEvent(text);

        // Our own read comes back too; it changes nothing on this screen.
        if (event && !(event.type === "read" && event.readerId === viewer.id)) {
          refresh();
        }
      },
      onOpen: refresh,
    });
  }, [conversationId, queryClient, viewer.id]);
}
