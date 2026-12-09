import { useEffect } from "react";

import { useSession } from "@/web/features/session";

import { syncPushSubscription } from "./push-subscription";

/** Once per opening of the app: keeps an allowed device subscribed for the signed-in person. */
export function usePushSync() {
  const { vapidPublicKey, actor } = useSession();
  // This device belongs to the team member, never to the person they act for.
  const isActing = actor !== null;

  useEffect(() => {
    if (isActing) {
      return;
    }

    syncPushSubscription(vapidPublicKey).catch((error: unknown) => {
      console.warn("Push subscription sync failed.", error);
    });
  }, [isActing, vapidPublicKey]);
}
