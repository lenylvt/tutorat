import { useMutation, useQueryClient } from "@tanstack/react-query";

import { sessionQuery } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError, toastSuccess } from "@/web/lib/toast-error";

/**
 * Takes the tutor role away. Not optimistic: the session decides the whole navigation, and
 * swapping it before the server agrees would hide pages the tutor may still need on failure.
 */
export function useStopTutoring() {
  const queryClient = useQueryClient();

  const stop = useMutation({
    mutationFn: async () => call(api.api.me["stop-tutoring"].$post()),
    onSuccess: async () => {
      await queryClient.invalidateQueries(sessionQuery);

      toastSuccess(
        "Vous n’êtes plus tuteur",
        "Vos séances déjà prévues restent. Vous pouvez redevenir tuteur depuis votre profil.",
      );
    },
    onError: (error) => toastError(error, () => stop.mutate()),
  });

  return stop;
}
