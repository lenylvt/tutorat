import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { LIVE_TOPICS, liveEventSchema } from "@/shared/live";
import { ACT_FOR_QUERY } from "@/shared/team/act-for";
import { readActForTarget } from "@/web/lib/act-for-target";
import { authClient } from "@/web/lib/auth-client";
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
  const navigate = useNavigate();

  useEffect(() => {
    // The team signed this person out: drop the cookies this device still holds and leave.
    async function leave() {
      await authClient.signOut().catch(() => undefined);

      queryClient.clear();

      await navigate({ to: "/connexion", replace: true });
    }

    const target = readActForTarget();

    // While acting for someone, the app follows that person's channel.
    const path =
      target === null
        ? "/api/live"
        : `/api/live?${new URLSearchParams({ [ACT_FOR_QUERY]: target.id }).toString()}`;

    const { close } = openLiveSocket(path, {
      onMessage: (text) => {
        const event = parseLiveEvent(text);

        // Signing the person out concerns their devices, not the team member acting for them.
        if (event !== null && "signedOut" in event && target === null) {
          close();

          void leave();

          return;
        }

        if (event === null || !("topics" in event)) {
          return;
        }

        for (const topic of event.topics) {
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

    return close;
  }, [navigate, queryClient]);
}
