import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { z } from "zod";

import type { groupSchema } from "@/shared/groups";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError, toastSuccess } from "@/web/lib/toast-error";

export type GroupInput = z.infer<typeof groupSchema>;

/**
 * Not optimistic: the server checks every period against the tutor's lessons before writing, so
 * the button shows progress and the tutor stays on the form if one is refused.
 */
export function useSaveGroup(groupId: string | null) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const save = useMutation({
    mutationFn: async (input: GroupInput) =>
      groupId
        ? call(api.api.groups[":id"].$put({ param: { id: groupId }, json: input })).then(
            () => groupId,
          )
        : call(api.api.groups.$post({ json: input })).then((group) => group.id),
    onSuccess: (id) => {
      toastSuccess(
        groupId ? "Groupe enregistré" : "Groupe créé",
        "Les élèves invités sont prévenus.",
      );

      void navigate({ to: "/groupes/$groupId", params: { groupId: id } });
    },
    onError: (error, input) => toastError(error, () => save.mutate(input)),
    onSettled: async () => queryClient.invalidateQueries({ queryKey: ["groups"] }),
  });

  return save;
}
