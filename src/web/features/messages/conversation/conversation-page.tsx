import { useQuery } from "@tanstack/react-query";

import { useDocumentTitle } from "@/web/lib/hooks/use-document-title";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";

import { ConversationHeader } from "./conversation-header";
import { MessageComposer } from "./message-composer";
import { conversationQuery } from "../message-queries";
import { MessageThread } from "./message-thread";
import { useDeleteMessage } from "./use-delete-message";
import { usePendingMessages } from "./use-pending-messages";
import { useLiveConversation } from "./use-live-conversation";

/** A conversation on the whole screen, live: header, messages, and the composer pinned at the bottom. */
export function ConversationPage({ conversationId }: { conversationId: string }) {
  const conversation = useQuery(conversationQuery(conversationId));
  const remove = useDeleteMessage(conversationId);
  const pending = usePendingMessages(conversationId);
  const data = conversation.data;

  useLiveConversation(conversationId);

  useDocumentTitle(data?.title ?? "Conversation");

  return (
    <div className="flex flex-1 flex-col">
      {conversation.isPending && (
        <div className="px-4 py-5">
          <LoadingRows count={6} />
        </div>
      )}
      {conversation.isError && (
        <div className="px-4 py-5">
          <ErrorState error={conversation.error} onRetry={() => void conversation.refetch()} />
        </div>
      )}
      {data && (
        <>
          <ConversationHeader conversation={data} />
          <MessageThread
            conversation={{
              ...data,
              messages: [...data.messages, ...pending.map((sent) => sent.message)],
            }}
            waitingIds={
              new Set(
                pending.filter((sent) => sent.isWaitingForNetwork).map((sent) => sent.message.id),
              )
            }
            onDelete={data.canDelete ? (messageId) => remove.mutate(messageId) : undefined}
          />
          <div className="sticky bottom-0 bg-background/92 px-3 pt-2 pb-[max(--spacing(3),env(safe-area-inset-bottom))] backdrop-blur-md lg:px-8">
            {data.canWrite ? (
              <MessageComposer conversationId={conversationId} key={conversationId} />
            ) : (
              <p className="py-2 text-center text-muted-foreground text-sm">
                {data.isArchived
                  ? "Conversation archivée : on ne peut plus y écrire."
                  : "Vous lisez cette conversation sans y écrire."}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
