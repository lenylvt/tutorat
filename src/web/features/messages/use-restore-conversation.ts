import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError } from "@/web/lib/toast-error";

import { conversationsQuery } from "./message-queries";

/** Brings a deleted conversation back for everyone in it. */
export function useRestoreConversation() {
  const queryClient = useQueryClient();

  const restore = useMutation({
    mutationFn: async (id: string) =>
      call(api.api.conversations[":id"].restore.$post({ param: { id } })),
    onError: (error, id) => toastError(error, () => restore.mutate(id)),
    onSettled: async () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: conversationsQuery.queryKey }),
        queryClient.invalidateQueries({ queryKey: ["team"] }),
      ]),
  });

  return (id: string) => restore.mutate(id);
}
