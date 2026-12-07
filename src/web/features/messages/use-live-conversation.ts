import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { z } from "zod";

import { conversationQuery, conversationsQuery } from "./message-queries";

const liveEventSchema = z.object({ type: z.literal("message") });
const PING_MS = 25_000;

function isMessageEvent(text: string) {
  try {
    return liveEventSchema.safeParse(JSON.parse(text)).success;
  } catch {
    return false;
  }
}

const RETRY_MS = 3000;

/**
 * Keeps a conversation open on its WebSocket: each new message re-reads the thread from the API,
 * which stays the single source of what a message looks like.
 */
export function useLiveConversation(conversationId: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    let socket: WebSocket | null = null;
    let ping = 0;
    let retry = 0;
    let isClosed = false;

    function connect() {
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";

      socket = new WebSocket(
        `${protocol}//${window.location.host}/api/conversations/${conversationId}/live`,
      );

      socket.addEventListener("open", () => {
        ping = window.setInterval(() => socket?.send("ping"), PING_MS);
      });

      socket.addEventListener("message", (event) => {
        if (typeof event.data !== "string" || event.data === "pong") {
          return;
        }

        if (isMessageEvent(event.data)) {
          void queryClient.invalidateQueries(conversationQuery(conversationId));

          void queryClient.invalidateQueries({
            queryKey: conversationsQuery.queryKey,
            exact: true,
          });
        }
      });

      socket.addEventListener("close", () => {
        window.clearInterval(ping);

        if (!isClosed) {
          retry = window.setTimeout(connect, RETRY_MS);
        }
      });
    }

    connect();

    return () => {
      isClosed = true;

      window.clearInterval(ping);

      window.clearTimeout(retry);

      socket?.close();
    };
  }, [conversationId, queryClient]);
}
