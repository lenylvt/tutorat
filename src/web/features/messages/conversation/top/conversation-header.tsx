import { useRouter } from "@tanstack/react-router";

import { cn } from "@/web/lib/cn";
import { ArrowLeftIcon, SearchIcon } from "@/web/lib/icons";
import { useBackHref } from "@/web/lib/screen/use-back-href";
import { Button } from "@/web/lib/ui/button";

import type { Conversation } from "../../message-queries";
import { ConversationDetailsDialog } from "./conversation-details-dialog";

type ConversationHeaderProps = {
  conversation: Conversation;
  /** Opens the find bar; absent while it is open. */
  onSearch?: () => void;
  /** Leaves a lesson or group chat; absent where the viewer cannot leave. */
  onLeave?: () => void;
  /** Deletes the conversation; absent where the viewer may not. */
  onDelete?: () => void;
  /** The list sits beside the conversation on a wide screen, so going back has no meaning there. */
  hasListBeside: boolean;
};

/**
 * Back to where the chat was opened from (the messages, or a team page), then the title, which
 * opens who is in it and what it belongs to.
 */
export function ConversationHeader({
  conversation,
  onSearch,
  onLeave,
  onDelete,
  hasListBeside,
}: ConversationHeaderProps) {
  const router = useRouter();
  const backHref = useBackHref("/messages");

  return (
    <header className="flex items-center gap-1 px-2 py-2 lg:px-4">
      <Button
        aria-label="Retour"
        className={cn("rounded-full", hasListBeside && "lg:hidden")}
        onClick={() => void router.navigate({ href: backHref })}
        size="icon"
        variant="ghost"
      >
        <ArrowLeftIcon aria-hidden="true" />
      </Button>
      <ConversationDetailsDialog
        conversation={conversation}
        onDelete={onDelete}
        onLeave={onLeave}
      />
      {onSearch && conversation.messages.length > 0 && (
        <Button
          aria-label="Rechercher dans la conversation"
          className="rounded-full"
          onClick={onSearch}
          size="icon"
          variant="ghost"
        >
          <SearchIcon aria-hidden="true" />
        </Button>
      )}
    </header>
  );
}
