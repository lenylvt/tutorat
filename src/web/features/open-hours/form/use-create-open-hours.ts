import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { z } from "zod";

import type { openHourSchema } from "@/shared/open-hours";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError, toastSuccess } from "@/web/lib/toast-error";

export type NewOpenHour = z.infer<typeof openHourSchema>;

/**
 * Not optimistic: the server checks every week for clashes and rooms before writing anything, so
 * the button shows progress and the teacher stays on the form if a week is refused.
 */
export function useCreateOpenHours() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const create = useMutation({
    mutationFn: async (input: NewOpenHour) => call(api.api["open-hours"].$post({ json: input })),
    onSuccess: ({ lessonIds }) => {
      toastSuccess(
        lessonIds.length > 1 ? `${lessonIds.length} séances ouvertes` : "Séance ouverte",
        "Les élèves concernés sont prévenus.",
      );

      void navigate({ to: "/open-hours" });
    },
    onError: (error, input) => toastError(error, () => create.mutate(input)),
    onSettled: async () => queryClient.invalidateQueries({ queryKey: ["open-hours"] }),
  });

  return create;
}
