import { useMutation, useQueryClient } from "@tanstack/react-query";

import { canDeleteConversation } from "@/shared/conversation/can-delete-conversation";
import { isTeam } from "@/shared/roles";
import { useSession, useViewer } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { CheckIcon, LogOutIcon, MessageCircleIcon, Trash2Icon } from "@/web/lib/icons";
import { toastError, toastUndo } from "@/web/lib/toast-error";

import { conversationQuery, conversationsQuery } from "../message-queries";
import type { ConversationSummary } from "../message-queries";
import { useDeleteConversation } from "../use-delete-conversation";
import type { RowAction } from "./swipeable-row";

type Change = { id: string; kind: "read" | "unread" | "leave" };

async function send({ id, kind }: Change) {
  const conversation = api.api.conversations[":id"];

  if (kind === "leave") {
    return call(conversation.membership.$delete({ param: { id } }));
  }

  return call(
    kind === "read"
      ? conversation.read.$post({ param: { id } })
      : conversation.read.$delete({ param: { id } }),
  );
}

/**
 * What can be done to a conversation from the list: mark it read or unread, leave a lesson or
 * group chat, or delete it. The list changes at once and comes back if the server refuses.
 */
export function useConversationActions() {
  const queryClient = useQueryClient();
  const { actor } = useSession();
  const viewer = useViewer();
  const remove = useDeleteConversation();
  const listKey = conversationsQuery.queryKey;

  const change = useMutation({
    mutationFn: send,
    onMutate: async ({ id, kind }) => {
      await queryClient.cancelQueries({ queryKey: listKey, exact: true });

      const previous = queryClient.getQueryData(listKey);

      queryClient.setQueryData(listKey, (current) =>
        kind === "leave"
          ? current?.filter((conversation) => conversation.id !== id)
          : current?.map((conversation) =>
              conversation.id === id
                ? { ...conversation, isUnread: kind === "unread" }
                : conversation,
            ),
      );

      return { previous };
    },
    onSuccess: (_result, { id, kind }) => {
      if (kind === "leave") {
        // Reading the conversation again is what brings its member back.
        toastUndo("Vous avez quitté la conversation", () => {
          void queryClient
            .fetchQuery({ ...conversationQuery(id), staleTime: 0 })
            .then(async () => queryClient.invalidateQueries({ queryKey: listKey, exact: true }))
            .catch((error: unknown) => toastError(error));
        });
      }
    },
    onError: (error, input, context) => {
      queryClient.setQueryData(listKey, context?.previous);

      toastError(error, () => change.mutate(input));
    },
    onSettled: async () => queryClient.invalidateQueries({ queryKey: listKey, exact: true }),
  });

  return function actionsFor(conversation: ConversationSummary) {
    const actions: Array<RowAction> = [];
    const { id } = conversation;

    // The team acting for someone reads in their place, but does not tidy their list's marks.
    if (actor === null && conversation.isMember && conversation.isUnread) {
      actions.push({
        label: "Marquer comme lu",
        shortLabel: "Lu",
        icon: CheckIcon,
        onSelect: () => change.mutate({ id, kind: "read" }),
      });
    } else if (actor === null && conversation.isMember && conversation.lastMessage !== null) {
      if (!conversation.isLastMine) {
        actions.push({
          label: "Marquer comme non lu",
          shortLabel: "Non lu",
          icon: MessageCircleIcon,
          onSelect: () => change.mutate({ id, kind: "unread" }),
        });
      }
    }

    if (conversation.isLeavable) {
      actions.push({
        label: "Quitter la conversation",
        shortLabel: "Quitter",
        icon: LogOutIcon,
        onSelect: () => change.mutate({ id, kind: "leave" }),
      });
    }

    if (actor === null && canDeleteConversation(conversation, isTeam(viewer.roles))) {
      actions.push({
        label: "Supprimer la conversation",
        shortLabel: "Supprimer",
        icon: Trash2Icon,
        isDestructive: true,
        onSelect: () => remove(id),
      });
    }

    return actions;
  };
}
