import { useQuery } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useRef, useState } from "react";

import { canDeleteConversation } from "@/shared/conversation/can-delete-conversation";
import { isTeam } from "@/shared/roles";
import { useSession, useViewer } from "@/web/features/session";
import { useDocumentTitle } from "@/web/lib/hooks/use-document-title";
import { useMediaQuery } from "@/web/lib/hooks/use-media-query";
import { usePublishPageTitle } from "@/web/lib/screen/page-title-store";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { useBackHref } from "@/web/lib/screen/use-back-href";

import { conversationQuery } from "../message-queries";
import type { ChatMessage, Conversation } from "../message-queries";
import { useDeleteConversation } from "../use-delete-conversation";
import { ConversationFooter } from "./footer/conversation-footer";
import { MessageThread } from "./message-thread";
import { ThreadSearchBar } from "./search/thread-search-bar";
import { useThreadSearch } from "./search/use-thread-search";
import { ConversationContextStrip } from "./top/conversation-context-strip";
import { ConversationHeader } from "./top/conversation-header";
import { ConversationListPane } from "./top/conversation-list-pane";
import { typingLabel } from "./typing-label";
import { useDeleteMessage } from "./use-delete-message";
import { useLeaveConversation } from "./use-leave-conversation";
import { useLiveConversation } from "./use-live-conversation";
import { usePendingMessages } from "./use-pending-messages";
import { useReactToMessage } from "./use-react-to-message";
import { useThreadFollow } from "./use-thread-follow";

// Mounted once the thread is there, so it can open on the first message that is new.
function ConversationBody({
  conversationId,
  conversation,
  hasListBeside,
}: {
  conversationId: string;
  conversation: Conversation;
  hasListBeside: boolean;
}) {
  const viewer = useViewer();
  const { actor } = useSession();
  const router = useRouter();
  const backHref = useBackHref("/messages");
  const deleteConversation = useDeleteConversation();
  const remove = useDeleteMessage(conversationId);
  const react = useReactToMessage(conversationId);
  const pending = usePendingMessages(conversationId, conversation.messages);
  const messages = [...conversation.messages, ...pending.map((sent) => sent.message)];
  const follow = useThreadFollow(messages, viewer.id, conversation.readUpTo);
  const live = useLiveConversation(conversationId);
  const search = useThreadSearch(messages);
  const leave = useLeaveConversation(conversationId);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);

  const canRemove =
    actor === null &&
    !conversation.isDeleted &&
    canDeleteConversation(
      { type: conversation.type ?? "direct", isMember: conversation.isMember ?? false },
      isTeam(viewer.roles),
    );

  function removeAndGoBack() {
    void router.navigate({ href: backHref });

    deleteConversation(conversationId);
  }

  function reply(message: ChatMessage) {
    setReplyingTo(message);

    // Within the tap, so a phone opens its keyboard; again once a closing menu has handed the
    // focus back to its button.
    inputRef.current?.focus();

    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  return (
    <>
      {/* The frame's grey behind the rounded corners: scrolled messages never show through. */}
      <div className="sticky top-[env(safe-area-inset-top)] z-20 bg-muted-solid max-lg:-mt-px">
        <div className="border-b bg-background max-lg:rounded-t-3xl max-lg:border-t lg:rounded-te-2xl">
          <ConversationHeader
            conversation={conversation}
            hasListBeside={hasListBeside}
            onDelete={canRemove ? removeAndGoBack : undefined}
            onLeave={conversation.canLeave ? () => leave.mutate() : undefined}
            onSearch={search.isOpen ? undefined : search.open}
          />
          {search.isOpen ? (
            <ThreadSearchBar search={search} />
          ) : (
            <ConversationContextStrip conversation={conversation} />
          )}
        </div>
      </div>
      <MessageThread
        conversation={{ ...conversation, messages }}
        endRef={follow.observeEnd}
        firstUnreadId={follow.firstUnreadId}
        onDelete={conversation.canDelete ? (messageId) => remove.mutate(messageId) : undefined}
        onReact={
          conversation.canWrite
            ? (messageId, reaction, isOn) => react.mutate({ messageId, reaction, isOn })
            : undefined
        }
        onReply={conversation.canWrite ? reply : undefined}
        search={search.isOpen ? { query: search.query, currentId: search.currentId } : undefined}
        unreadRef={follow.unreadRef}
        waitingIds={
          new Set(pending.filter((sent) => sent.isWaitingForNetwork).map((sent) => sent.message.id))
        }
      />
      <ConversationFooter
        conversation={conversation}
        conversationId={conversationId}
        inputRef={inputRef}
        isAtBottom={follow.isAtBottom}
        onCancelReply={() => setReplyingTo(null)}
        onScrollToEnd={follow.scrollToEnd}
        onTyping={live.sendTyping}
        replyingTo={replyingTo}
        typing={typingLabel(live.typingNames)}
        unseenCount={follow.unseenCount}
      />
    </>
  );
}

/**
 * A conversation, live: header and context pinned at the top, messages, the composer pinned at the
 * bottom. On a wide screen the list of conversations stays beside it.
 */
export function ConversationPage({ conversationId }: { conversationId: string }) {
  const conversation = useQuery(conversationQuery(conversationId));
  const isWide = useMediaQuery("lg");
  // Opened from a team page, the way back leads there: the person's own list would only confuse.
  const hasListBeside = useBackHref("/messages").startsWith("/messages") && isWide;

  const title = conversation.data?.title ?? "Conversation";

  useDocumentTitle(title);

  usePublishPageTitle(title);

  return (
    <div className="flex flex-1">
      {hasListBeside && <ConversationListPane currentId={conversationId} />}
      <div className="flex min-w-0 flex-1 flex-col">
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
            hasListBeside={hasListBeside}
            key={conversationId}
          />
        )}
      </div>
    </div>
  );
}
