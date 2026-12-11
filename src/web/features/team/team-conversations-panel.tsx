import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import type { TeamConversationFilter } from "@/shared/team/conversation-filter";
import { matchesConversation, TeamConversationRow } from "@/web/features/messages";
import { OpenDirectDialog } from "@/web/features/team-booking";
import { SearchInput } from "@/web/lib/controls/search-input";
import { formatCountOf } from "@/web/lib/format";
import { Panel } from "@/web/lib/screen/panel";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Toolbar } from "@/web/lib/screen/toolbar";
import { Button } from "@/web/lib/ui/button";

import type { ExchangesSearch } from "./exchanges-search";
import { TeamConversationChips } from "./team-conversation-chips";
import { teamConversationsQuery } from "./team-queries";

type TeamConversationsPanelProps = {
  /** "support" turns the page into the support inbox. */
  isSupportInbox?: boolean;
  search: ExchangesSearch;
  onSearchChange: (search: ExchangesSearch) => void;
};

/**
 * Every conversation, readable by the team; the support inbox is the same list, support only,
 * with the threads waiting for an answer on top.
 */
export function TeamConversationsPanel({
  isSupportInbox = false,
  search,
  onSearchChange,
}: TeamConversationsPanelProps) {
  const filter: TeamConversationFilter = {
    type: isSupportInbox ? "support" : search.type,
    state: search.etat,
  };

  const conversations = useQuery(teamConversationsQuery(filter));
  const [text, setText] = useState("");

  const shown = (conversations.data ?? [])
    .filter((conversation) => matchesConversation(conversation, text))
    // A stable sort: within each half, the newest message stays first.
    .toSorted((a, b) => (isSupportInbox ? Number(b.isAwaitingTeam) - Number(a.isAwaitingTeam) : 0));

  const isNarrowed =
    text !== "" || search.etat !== undefined || (!isSupportInbox && search.type !== undefined);

  return (
    <Panel>
      <Toolbar actions={<OpenDirectDialog />}>
        <SearchInput label="Nom, titre ou message" onChange={setText} value={text} />
        <TeamConversationChips
          isSupportInbox={isSupportInbox}
          onSearchChange={onSearchChange}
          search={search}
        />
      </Toolbar>
      {conversations.isPending && <LoadingRows count={6} />}
      {conversations.isError && (
        <ErrorState error={conversations.error} onRetry={() => void conversations.refetch()} />
      )}
      {conversations.data && (
        <Section isFlush title={formatCountOf(shown.length, "conversation")}>
          {shown.length === 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <p className="text-muted-foreground">
                {emptyMessage(search.etat, isSupportInbox, isNarrowed)}
              </p>
              {isNarrowed && (
                <Button
                  onClick={() => {
                    setText("");

                    onSearchChange({ onglet: search.onglet });
                  }}
                  size="sm"
                  variant="outline"
                >
                  Effacer les filtres
                </Button>
              )}
            </div>
          )}
          {shown.map((conversation) => (
            <TeamConversationRow conversation={conversation} key={conversation.id} />
          ))}
        </Section>
      )}
    </Panel>
  );
}

function emptyMessage(
  state: ExchangesSearch["etat"],
  isSupportInbox: boolean,
  isNarrowed: boolean,
) {
  if (state === "deleted") {
    return "Aucune conversation supprimée.";
  }

  if (state === "awaiting") {
    return "Tout le monde a eu sa réponse.";
  }

  if (isNarrowed) {
    return "Aucune conversation ne correspond.";
  }

  return isSupportInbox ? "Aucun message au support." : "Aucune conversation.";
}
