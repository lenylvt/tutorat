import type { RefObject } from "react";

import { formatCountOf } from "@/web/lib/format";
import { ArrowDownIcon } from "@/web/lib/icons";
import { Button } from "@/web/lib/ui/button";

import type { ChatMessage, Conversation } from "../../message-queries";
import { DeletedNotice } from "./deleted-notice";
import { MessageComposer } from "./message-composer";
import { useTypeToFocus } from "./use-type-to-focus";

type ConversationFooterProps = {
  conversation: Conversation;
  conversationId: string;
  typing: string | null;
  isAtBottom: boolean;
  unseenCount: number;
  onScrollToEnd: () => void;
  onTyping: () => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  replyingTo: ChatMessage | null;
  onCancelReply: () => void;
};

/** Pinned at the bottom: who is writing, the way back down, and the composer. */
export function ConversationFooter({
  conversation,
  conversationId,
  typing,
  isAtBottom,
  unseenCount,
  onScrollToEnd,
  onTyping,
  inputRef,
  replyingTo,
  onCancelReply,
}: ConversationFooterProps) {
  const unseen = formatCountOf(unseenCount, "nouveau message", "nouveaux messages");

  useTypeToFocus(inputRef);

  return (
    <div className="sticky bottom-0 z-10 bg-background/92 px-3 pt-2 pb-[max(--spacing(3),env(safe-area-inset-bottom))] backdrop-blur-md lg:px-6">
      {typing && (
        <p
          className="absolute -top-7 start-3 rounded-full bg-muted px-2.5 py-0.5 text-muted-foreground text-xs lg:start-6"
          role="status"
        >
          {typing}
        </p>
      )}
      {!isAtBottom && (
        <Button
          aria-label={unseenCount > 0 ? `Voir ${unseen}` : "Revenir aux derniers messages"}
          className="absolute -top-12 end-3 rounded-full shadow-xs/5 lg:end-6"
          onClick={onScrollToEnd}
          onPointerDown={(event) => event.preventDefault()}
          size={unseenCount > 0 ? "sm" : "icon-sm"}
          variant="outline"
        >
          <ArrowDownIcon aria-hidden="true" />
          {unseenCount > 0 && <span className="tabular-nums">{unseen}</span>}
        </Button>
      )}
      {conversation.isDeleted && <DeletedNotice conversationId={conversationId} />}
      {!conversation.isDeleted && conversation.canWrite && (
        <>
          {conversation.isTeamReply && (
            <p className="pb-1.5 text-center text-muted-foreground text-xs">
              Vous répondez pour l’équipe, signé de votre nom.
            </p>
          )}
          <MessageComposer
            conversationId={conversationId}
            inputRef={inputRef}
            onCancelReply={onCancelReply}
            onTyping={onTyping}
            replyingTo={replyingTo}
          />
        </>
      )}
      {!conversation.isDeleted && !conversation.canWrite && (
        <p className="py-2 text-center text-muted-foreground text-sm">
          {conversation.isArchived
            ? "Conversation archivée : on ne peut plus y écrire."
            : "Vous lisez cette conversation sans y écrire."}
        </p>
      )}
    </div>
  );
}
