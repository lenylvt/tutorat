import { useSession } from "@/web/features/session";
import { RotateCcwIcon, Trash2Icon } from "@/web/lib/icons";

import { ConversationListItem } from "./list/conversation-list-item";
import type { ConversationSummary } from "./message-queries";
import { useDeleteConversation } from "./use-delete-conversation";
import { useRestoreConversation } from "./use-restore-conversation";

/** A conversation in the team's lists: swipe or right click to delete it, or to restore it. */
export function TeamConversationRow({ conversation }: { conversation: ConversationSummary }) {
  const { actor } = useSession();
  const remove = useDeleteConversation();
  const restore = useRestoreConversation();
  const { id } = conversation;

  const action = conversation.isDeleted
    ? {
        label: "Restaurer la conversation",
        shortLabel: "Restaurer",
        icon: RotateCcwIcon,
        onSelect: () => restore(id),
      }
    : {
        label: "Supprimer la conversation",
        shortLabel: "Supprimer",
        icon: Trash2Icon,
        isDestructive: true,
        onSelect: () => remove(id),
      };

  return (
    <ConversationListItem
      actions={actor === null ? [action] : []}
      conversation={conversation}
      isTeamView
    />
  );
}
