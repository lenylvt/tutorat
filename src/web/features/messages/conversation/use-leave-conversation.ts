import { useRouter } from "@tanstack/react-router";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { useBackHref } from "@/web/lib/screen/use-back-href";
import { toastUndo } from "@/web/lib/toast-error";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";

import { conversationsQuery } from "../message-queries";

/**
 * Leaves a lesson or group chat: it leaves the list at once and the screen goes back. Opening the
 * chat again from its lesson or group, or "Annuler", brings the person back in.
 */
export function useLeaveConversation(conversationId: string) {
  const router = useRouter();
  const backHref = useBackHref("/messages");

  return useOptimisticMutation({
    queryKey: conversationsQuery.queryKey,
    mutationFn: async () => {
      void router.navigate({ href: backHref });

      return call(
        api.api.conversations[":id"].membership.$delete({ param: { id: conversationId } }),
      );
    },
    apply: (current) => current.filter((conversation) => conversation.id !== conversationId),
    invalidate: [conversationsQuery.queryKey],
    onSuccess: () =>
      toastUndo(
        "Vous avez quitté la conversation",
        () => void router.navigate({ to: "/messages/$conversationId", params: { conversationId } }),
      ),
  });
}
