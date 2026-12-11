import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError, toastUndo } from "@/web/lib/toast-error";

import { conversationsQuery } from "./message-queries";
import { useRestoreConversation } from "./use-restore-conversation";

/**
 * Hides a conversation for everyone in it, with "Annuler" rather than a question first: nothing
 * is erased. It leaves the list at once and comes back if the server refuses.
 */
export function useDeleteConversation() {
  const queryClient = useQueryClient();
  const restore = useRestoreConversation();
  const listKey = conversationsQuery.queryKey;

  const remove = useMutation({
    mutationFn: async (id: string) => call(api.api.conversations[":id"].$delete({ param: { id } })),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: listKey, exact: true });

      const previous = queryClient.getQueryData(listKey);

      queryClient.setQueryData(listKey, (current) =>
        current?.filter((conversation) => conversation.id !== id),
      );

      return { previous };
    },
    onSuccess: (_result, id) => toastUndo("Conversation supprimée", () => restore(id)),
    onError: (error, id, context) => {
      queryClient.setQueryData(listKey, context?.previous);

      toastError(error, () => remove.mutate(id));
    },
    onSettled: async () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: listKey, exact: true }),
        queryClient.invalidateQueries({ queryKey: ["team"] }),
      ]),
  });

  return (id: string) => remove.mutate(id);
}
