import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";

import { roomEventSchema } from "@/shared/conversations";
import { useViewer } from "@/web/features/session";
import { openLiveSocket } from "@/web/lib/open-live-socket";

import { conversationQuery } from "../message-queries";

// Sent at most this often while someone types, and shown a little longer, so it never flickers.
const TYPING_SENT_EVERY_MS = 3000;
const TYPING_SHOWN_MS = 5000;

type Typer = { userId: string; name: string; until: number };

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
 * It also says who is writing, and tells the others when this person is. The list of
 * conversations follows through the person's live channel.
 */
export function useLiveConversation(conversationId: string) {
  const queryClient = useQueryClient();
  const viewer = useViewer();
  const socketRef = useRef<{ send: (text: string) => void } | null>(null);
  const lastTypingSentRef = useRef(0);
  const [typers, setTypers] = useState<ReadonlyArray<Typer>>([]);

  useEffect(() => {
    const refresh = () => void queryClient.invalidateQueries(conversationQuery(conversationId));

    const live = openLiveSocket(`/api/conversations/${conversationId}/live`, {
      onMessage: (text) => {
        const event = parseRoomEvent(text);

        if (event?.type === "typing") {
          setTypers((current) => [
            ...current.filter((typer) => typer.userId !== event.userId),
            { userId: event.userId, name: event.name, until: Date.now() + TYPING_SHOWN_MS },
          ]);

          return;
        }

        // Whoever was writing most likely just sent it; anyone still at it says so again.
        if (event?.type === "message") {
          setTypers([]);
        }

        // Our own read comes back too; it changes nothing on this screen.
        if (event && !(event.type === "read" && event.readerId === viewer.id)) {
          refresh();
        }
      },
      onOpen: refresh,
    });

    socketRef.current = live;

    return () => {
      live.close();

      socketRef.current = null;
    };
  }, [conversationId, queryClient, viewer.id]);

  useEffect(() => {
    if (typers.length === 0) {
      return;
    }

    const nextEnd = Math.min(...typers.map((typer) => typer.until));

    const timer = window.setTimeout(
      () => setTypers((current) => current.filter((typer) => typer.until > Date.now())),
      Math.max(0, nextEnd - Date.now()),
    );

    return () => window.clearTimeout(timer);
  }, [typers]);

  const sendTyping = useCallback(() => {
    const now = Date.now();

    if (now - lastTypingSentRef.current >= TYPING_SENT_EVERY_MS) {
      lastTypingSentRef.current = now;

      socketRef.current?.send("typing");
    }
  }, []);

  return { typingNames: typers.map((typer) => typer.name), sendTyping };
}
