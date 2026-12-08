import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { LIVE_TOPICS, liveEventSchema } from "@/shared/live";
import { openLiveSocket } from "@/web/lib/open-live-socket";

function parseLiveEvent(text: string) {
  try {
    const parsed = liveEventSchema.safeParse(JSON.parse(text));

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * Listens to the signed-in person's live channel and re-reads what it names: the bell, the inbox,
 * the lessons… as soon as the server changes them, with no polling.
 */
export function useLiveUpdates() {
  const queryClient = useQueryClient();

  useEffect(() => {
    return openLiveSocket("/api/live", {
      onMessage: (text) => {
        for (const topic of parseLiveEvent(text)?.topics ?? []) {
          void queryClient.invalidateQueries({ queryKey: [topic] });
        }
      },
      // Back from offline: anything may have changed meanwhile.
      onOpen: () => {
        for (const topic of LIVE_TOPICS) {
          void queryClient.invalidateQueries({ queryKey: [topic] });
        }
      },
    });
  }, [queryClient]);
}
