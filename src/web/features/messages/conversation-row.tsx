import { Link } from "@tanstack/react-router";

import { cn } from "@/web/lib/cn";
import { Badge } from "@/web/lib/ui/badge";

import { ConversationIcon } from "./conversation-icon";
import type { ConversationSummary } from "./message-queries";
import { messagePreview } from "./message-preview";
import { useListTime } from "./use-list-time";

type ConversationRowProps = {
  conversation: ConversationSummary;
  /** Adds who is in it and whether the team owes an answer, for the team's lists. */
  isTeamView?: boolean;
  /** The conversation open beside the list. */
  isCurrent?: boolean;
};

export function ConversationRow({
  conversation,
  isTeamView = false,
  isCurrent = false,
}: ConversationRowProps) {
  const time = useListTime()(conversation.lastMessageAt);
  const isAwaiting = isTeamView && conversation.isAwaitingTeam;
  const isHighlighted = conversation.isUnread || isAwaiting;
  const people = conversation.participants.map((person) => person.name).join(", ");

  return (
    <Link
      aria-current={isCurrent ? "page" : undefined}
      className="flex min-h-18 items-center gap-3 px-4 py-3 outline-none [-webkit-touch-callout:none] hover:bg-hover focus-visible:bg-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-[current=page]:bg-selected"
      data-conversation-row=""
      params={{ conversationId: conversation.id }}
      to="/messages/$conversationId"
    >
      <ConversationIcon type={conversation.type} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-baseline gap-2">
          <span
            className={cn(
              "min-w-0 flex-1 truncate",
              isHighlighted ? "font-semibold" : "font-medium",
            )}
          >
            {conversation.title}
          </span>
          {time && (
            <span
              className={cn(
                "shrink-0 text-xs tabular-nums",
                isHighlighted ? "font-medium text-foreground" : "text-muted-foreground",
              )}
            >
              {time}
            </span>
          )}
        </span>
        <span className="flex items-center gap-2">
          <span
            className={cn(
              "min-w-0 flex-1 truncate text-sm",
              isHighlighted ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {messagePreview(conversation)}
          </span>
          {isAwaiting && <Badge variant="warning">À répondre</Badge>}
          {conversation.isArchived && <Badge variant="outline">Archivée</Badge>}
          {conversation.isDeleted && <Badge variant="error">Supprimée</Badge>}
          {conversation.isUnread && (
            <span
              aria-label="Non lu"
              className="size-2.5 shrink-0 rounded-full bg-primary"
              role="img"
            />
          )}
        </span>
        {isTeamView && conversation.type !== "direct" && people !== "" && (
          <span className="truncate text-muted-foreground text-xs" title={people}>
            {people}
          </span>
        )}
      </span>
    </Link>
  );
}
