import { Link } from "@tanstack/react-router";

import { cn } from "@/web/lib/cn";

import { ConversationIcon } from "./conversation-icon";
import type { ConversationSummary } from "./message-queries";
import { useListTime } from "./use-list-time";

export function ConversationRow({ conversation }: { conversation: ConversationSummary }) {
  const time = useListTime()(conversation.lastMessageAt);

  return (
    <Link
      className="flex min-h-16 items-center gap-3 px-4 py-3 outline-none hover:bg-accent/50 focus-visible:bg-accent/50"
      params={{ conversationId: conversation.id }}
      to="/messages/$conversationId"
    >
      <ConversationIcon type={conversation.type} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-baseline gap-2">
          <span
            className={cn(
              "min-w-0 flex-1 truncate",
              conversation.isUnread ? "font-semibold" : "font-medium",
            )}
          >
            {conversation.title}
          </span>
          {time && (
            <span
              className={cn(
                "shrink-0 text-xs tabular-nums",
                conversation.isUnread ? "font-medium text-foreground" : "text-muted-foreground",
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
              conversation.isUnread ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {conversation.lastMessage ?? "Pas encore de message"}
          </span>
          {conversation.isUnread && (
            <span
              aria-label="Non lu"
              className="size-2.5 shrink-0 rounded-full bg-primary"
              role="img"
            />
          )}
        </span>
      </span>
    </Link>
  );
}
