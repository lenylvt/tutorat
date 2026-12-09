import { useQuery } from "@tanstack/react-query";
import { ArrowDownIcon } from "@/web/lib/icons";

import { useViewer } from "@/web/features/session";
import { formatCountOf } from "@/web/lib/format";
import { useDocumentTitle } from "@/web/lib/hooks/use-document-title";
import { usePublishPageTitle } from "@/web/lib/screen/page-title-store";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Button } from "@/web/lib/ui/button";

import { ConversationHeader } from "./conversation-header";
import { MessageComposer } from "./message-composer";
import { conversationQuery } from "../message-queries";
import type { Conversation } from "../message-queries";
import { MessageThread } from "./message-thread";
import { useDeleteMessage } from "./use-delete-message";
import { useLeaveConversation } from "./use-leave-conversation";
import { usePendingMessages } from "./use-pending-messages";
import { useReactToMessage } from "./use-react-to-message";
import { useLiveConversation } from "./use-live-conversation";
import { typingLabel } from "./typing-label";
import { useThreadFollow } from "./use-thread-follow";
import { ThreadSearchBar } from "./search/thread-search-bar";
import { useThreadSearch } from "./search/use-thread-search";

// Mounted once the thread is there, so it can open on the first message that is new.
function ConversationBody({
  conversationId,
  conversation,
}: {
  conversationId: string;
  conversation: Conversation;
}) {
  const viewer = useViewer();
  const remove = useDeleteMessage(conversationId);
  const react = useReactToMessage(conversationId);
  const pending = usePendingMessages(conversationId);
  const messages = [...conversation.messages, ...pending.map((sent) => sent.message)];
  const follow = useThreadFollow(messages, viewer.id, conversation.readUpTo);
  const live = useLiveConversation(conversationId);
  const typing = typingLabel(live.typingNames);
  const search = useThreadSearch(messages);
  const leave = useLeaveConversation(conversationId);

  return (
    <>
      <ConversationHeader
        conversation={conversation}
        onLeave={conversation.canLeave ? () => leave.mutate() : undefined}
        onSearch={search.isOpen ? undefined : search.open}
      />
      {search.isOpen && <ThreadSearchBar search={search} />}
      <MessageThread
        conversation={{ ...conversation, messages }}
        endRef={follow.observeEnd}
        firstUnreadId={follow.firstUnreadId}
        onDelete={conversation.canDelete ? (messageId) => remove.mutate(messageId) : undefined}
        search={search.isOpen ? { query: search.query, currentId: search.currentId } : undefined}
        onReact={
          conversation.canWrite
            ? (messageId, reaction, isOn) => react.mutate({ messageId, reaction, isOn })
            : undefined
        }
        unreadRef={follow.unreadRef}
        waitingIds={
          new Set(pending.filter((sent) => sent.isWaitingForNetwork).map((sent) => sent.message.id))
        }
      />
      <div className="sticky bottom-0 bg-background/92 px-3 pt-2 pb-[max(--spacing(3),env(safe-area-inset-bottom))] backdrop-blur-md lg:px-8">
        {typing && (
          <p className="absolute -top-7 start-3 rounded-full bg-muted px-2.5 py-0.5 text-muted-foreground text-xs lg:start-8">
            {typing}
          </p>
        )}
        {!follow.isAtBottom && (
          <Button
            aria-label={
              follow.unseenCount > 0
                ? `Voir ${formatCountOf(follow.unseenCount, "nouveau message", "nouveaux messages")}`
                : "Revenir aux derniers messages"
            }
            className="absolute -top-12 end-3 rounded-full shadow-xs/5 lg:end-8"
            onClick={follow.scrollToEnd}
            size={follow.unseenCount > 0 ? "sm" : "icon-sm"}
            variant="outline"
          >
            <ArrowDownIcon aria-hidden="true" />
            {follow.unseenCount > 0 && (
              <span className="tabular-nums">
                {formatCountOf(follow.unseenCount, "nouveau message", "nouveaux messages")}
              </span>
            )}
          </Button>
        )}
        {conversation.canWrite ? (
          <MessageComposer conversationId={conversationId} onTyping={live.sendTyping} />
        ) : (
          <p className="py-2 text-center text-muted-foreground text-sm">
            {conversation.isArchived
              ? "Conversation archivée : on ne peut plus y écrire."
              : "Vous lisez cette conversation sans y écrire."}
          </p>
        )}
      </div>
    </>
  );
}

/** A conversation on the whole screen, live: header, messages, and the composer pinned at the bottom. */
export function ConversationPage({ conversationId }: { conversationId: string }) {
  const conversation = useQuery(conversationQuery(conversationId));

  const title = conversation.data?.title ?? "Conversation";

  useDocumentTitle(title);

  usePublishPageTitle(title);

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
      {conversation.data && (
        <ConversationBody
          conversation={conversation.data}
          conversationId={conversationId}
          key={conversationId}
        />
      )}
    </div>
  );
}
