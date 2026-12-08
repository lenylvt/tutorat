import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { useSession } from "@/web/features/session";
import { errorMessage } from "@/web/lib/api-call";
import { toastError, toastSuccess } from "@/web/lib/toast-error";

import { askPushPermission, pushPermission, subscribeToPush } from "./push-subscription";

/** The permission on this device, and `enable` to call straight from a tap. */
export function useEnablePush() {
  const { vapidPublicKey } = useSession();
  const [permission, setPermission] = useState(pushPermission);

  const subscribe = useMutation({
    mutationFn: async (asked: Promise<NotificationPermission>) =>
      subscribeToPush(vapidPublicKey, asked),
    onSuccess: () => {
      setPermission("granted");

      toastSuccess("Notifications activées sur cet appareil");
    },
    onError: (error) => {
      setPermission(pushPermission());

      toastError(new Error(errorMessage(error)));
    },
  });

  return {
    permission,
    isPending: subscribe.isPending,
    // The system prompt starts here, inside the tap; the rest follows in the mutation.
    enable: () => subscribe.mutate(askPushPermission()),
  };
}
