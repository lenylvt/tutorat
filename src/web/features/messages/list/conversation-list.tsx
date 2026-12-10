import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { useSession, useViewer } from "@/web/features/session";
import { isTeam } from "@/shared/roles";
import { SearchInput } from "@/web/lib/controls/search-input";
import { MessagesSquareIcon } from "@/web/lib/icons";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Button } from "@/web/lib/ui/button";

import { conversationsQuery } from "../message-queries";
import type { ConversationSummary } from "../message-queries";
import type { ConversationFilter } from "../messages-search";
import { SupportRow } from "../support-row";
import { ConversationListItem } from "./conversation-list-item";
import { ConversationFilterChips } from "./conversation-filter-chips";
import { isInFilter, matchesConversation } from "./filter-conversations";
import { moveRowFocus } from "./move-row-focus";
import { useConversationActions } from "./use-conversation-actions";

function isOwnSupport(conversation: ConversationSummary, viewerId: string) {
  return conversation.type === "support" && conversation.ownerId === viewerId;
}

function isTyping() {
  return document.activeElement?.matches("input, textarea, select, [contenteditable]") ?? false;
}

type ConversationListProps = {
  filter: ConversationFilter;
  onFilterChange: (filter: ConversationFilter) => void;
  /** The conversation open beside the list, on a wide screen. */
  currentId?: string;
};

/** The person's conversations, newest first, with search and filters. "/" jumps to the search. */
export function ConversationList({ filter, onFilterChange, currentId }: ConversationListProps) {
  const { features } = useSession();
  const viewer = useViewer();
  const conversations = useQuery(conversationsQuery);
  const actionsFor = useConversationActions();
  const searchRef = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const all = conversations.data ?? [];

  // Beside an open conversation, "/" belongs to what is being written there.
  const hasShortcut = currentId === undefined;

  useEffect(() => {
    if (!hasShortcut) {
      return;
    }

    function focusSearch(event: KeyboardEvent) {
      if (event.key === "/" && !isTyping()) {
        event.preventDefault();

        searchRef.current?.querySelector("input")?.focus();
      }
    }

    window.addEventListener("keydown", focusSearch);

    return () => window.removeEventListener("keydown", focusSearch);
  }, [hasShortcut]);

  // The thread with the team stays on top, however old its last message.
  const shown = all
    .filter(
      (conversation) => isInFilter(conversation, filter) && matchesConversation(conversation, text),
    )
    .toSorted((a, b) => Number(isOwnSupport(b, viewer.id)) - Number(isOwnSupport(a, viewer.id)));

  const isNarrowed = filter !== "all" || text !== "";
  const hasSupport = all.some((conversation) => isOwnSupport(conversation, viewer.id));

  // The team answers support threads from its own inbox, so it never writes to itself here.
  const showSupportRow =
    features.supportChat && !isTeam(viewer.roles) && !hasSupport && !isNarrowed;

  if (conversations.isPending) {
    return <LoadingRows count={5} />;
  }

  if (conversations.isError) {
    return <ErrorState error={conversations.error} onRetry={() => void conversations.refetch()} />;
  }

  return (
    <div className="flex flex-col gap-3" onKeyDown={moveRowFocus} role="presentation">
      {all.length > 0 && (
        <>
          <div ref={searchRef}>
            <SearchInput
              className="sm:w-full"
              label="Chercher une conversation"
              onChange={setText}
              value={text}
            />
          </div>
          <ConversationFilterChips conversations={all} onChange={onFilterChange} value={filter} />
        </>
      )}
      <div className="flex flex-col divide-y overflow-hidden rounded-2xl border bg-card">
        {showSupportRow && <SupportRow />}
        {shown.map((conversation) => (
          <ConversationListItem
            actions={conversation.id === currentId ? [] : actionsFor(conversation)}
            conversation={conversation}
            isCurrent={conversation.id === currentId}
            key={conversation.id}
          />
        ))}
        {all.length === 0 && (
          <EmptyState
            description="Chaque séance et chaque groupe a sa conversation : elles apparaîtront ici."
            icon={MessagesSquareIcon}
            title="Aucune conversation"
          />
        )}
        {all.length > 0 && shown.length === 0 && (
          <div className="flex flex-col items-center gap-3 px-4 py-6 text-center">
            <p className="text-muted-foreground">
              {filter === "unread" && text === ""
                ? "Vous avez tout lu."
                : "Aucune conversation ne correspond."}
            </p>
            <Button
              onClick={() => {
                setText("");

                onFilterChange("all");
              }}
              size="sm"
              variant="outline"
            >
              Voir toutes les conversations
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
