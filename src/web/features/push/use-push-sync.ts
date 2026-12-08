import { useEffect } from "react";

import { useSession } from "@/web/features/session";

import { syncPushSubscription } from "./push-subscription";

/** Once per opening of the app: keeps an allowed device subscribed for the signed-in person. */
export function usePushSync() {
  const { vapidPublicKey } = useSession();

  useEffect(() => {
    syncPushSubscription(vapidPublicKey).catch((error: unknown) => {
      console.warn("Push subscription sync failed.", error);
    });
  }, [vapidPublicKey]);
}
