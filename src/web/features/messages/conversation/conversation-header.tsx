import { Link, useRouter } from "@tanstack/react-router";
import {
  ArrowLeftIcon,
  CalendarIcon,
  LogOutIcon,
  SearchIcon,
  UsersRoundIcon,
} from "@/web/lib/icons";

import { useBackHref } from "@/web/lib/screen/use-back-href";
import { Button } from "@/web/lib/ui/button";

import { ConversationIcon } from "../conversation-icon";
import type { Conversation } from "../message-queries";

type ConversationHeaderProps = {
  conversation: Conversation;
  /** Opens the find bar; absent while it is open. */
  onSearch?: () => void;
  /** Leaves a lesson or group chat; absent where the viewer cannot leave. */
  onLeave?: () => void;
};

/**
 * Back to where the chat was opened from (the messages, or a team page), who is in it, and the
 * lesson or group it belongs to.
 */
export function ConversationHeader({ conversation, onSearch, onLeave }: ConversationHeaderProps) {
  const router = useRouter();
  const backHref = useBackHref("/messages");
  const people = conversation.members.map((member) => member.name).join(", ");

  return (
    <header className="flex items-center gap-2 border-b px-2 py-2 lg:px-6">
      <Button
        aria-label="Retour"
        className="rounded-full"
        onClick={() => void router.navigate({ href: backHref })}
        size="icon"
        variant="ghost"
      >
        <ArrowLeftIcon aria-hidden="true" />
      </Button>
      <ConversationIcon className="size-9" type={conversation.type ?? "direct"} />
      <div className="flex min-w-0 flex-1 flex-col">
        <h1 className="truncate font-semibold">{conversation.title}</h1>
        <p className="truncate text-muted-foreground text-xs" title={people}>
          {people}
        </p>
      </div>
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
      {conversation.lessonId && (
        <Button
          aria-label="Voir la séance"
          className="rounded-full"
          render={<Link params={{ lessonId: conversation.lessonId }} to="/seances/$lessonId" />}
          size="icon"
          variant="ghost"
        >
          <CalendarIcon aria-hidden="true" />
        </Button>
      )}
      {conversation.groupId && (
        <Button
          aria-label="Voir le groupe"
          className="rounded-full"
          render={<Link params={{ groupId: conversation.groupId }} to="/groupes/$groupId" />}
          size="icon"
          variant="ghost"
        >
          <UsersRoundIcon aria-hidden="true" />
        </Button>
      )}
      {onLeave && (
        <Button
          aria-label="Quitter la conversation"
          className="rounded-full"
          onClick={onLeave}
          size="icon"
          title="Quitter la conversation"
          variant="ghost"
        >
          <LogOutIcon aria-hidden="true" />
        </Button>
      )}
    </header>
  );
}
