import { useMutationState } from "@tanstack/react-query";

import { messageSchema } from "@/shared/conversations";
import { useViewer } from "@/web/features/session";

import type { ChatMessage } from "../message-queries";
import { sendMessageKey } from "./use-send-message";

/**
 * The messages this person sent that the server does not have yet, shaped like the thread's own,
 * and whether each is waiting for the network rather than on its way.
 */
export function usePendingMessages(conversationId: string, thread: ReadonlyArray<ChatMessage>) {
  const viewer = useViewer();

  const sends = useMutationState({
    filters: { mutationKey: sendMessageKey(conversationId), status: "pending" },
    select: (mutation) => ({ id: mutation.mutationId, state: mutation.state }),
  });

  return sends.flatMap(({ id, state }) => {
    const sent = messageSchema.safeParse(state.variables);

    if (!sent.success) {
      return [];
    }

    const quoted = thread.find((candidate) => candidate.id === sent.data.replyToId);

    const message: ChatMessage = {
      id: `pending-${id}`,
      conversationId,
      authorId: viewer.id,
      authorName: viewer.name,
      body: sent.data.body,
      isFromTeam: false,
      linkType: sent.data.linkType,
      linkId: sent.data.linkId,
      replyToId: sent.data.replyToId ?? null,
      replyTo: quoted
        ? {
            id: quoted.id,
            authorName: quoted.authorName,
            body: quoted.body,
            isDeleted: false,
          }
        : null,
      deletedAt: null,
      createdAt: new Date(state.submittedAt).toISOString(),
      files: [],
      reactions: [],
    };

    return [{ message, isWaitingForNetwork: state.isPaused || state.failureCount > 0 }];
  });
}
