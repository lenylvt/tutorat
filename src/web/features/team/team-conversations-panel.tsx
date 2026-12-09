import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { ConversationRow } from "@/web/features/messages";
import { matchesText } from "@/web/lib/matches-text";
import { Panel } from "@/web/lib/screen/panel";
import { OpenDirectDialog } from "@/web/features/team-booking";
import { SearchInput } from "@/web/lib/controls/search-input";
import { formatCountOf } from "@/web/lib/format";
import { Section } from "@/web/lib/screen/section";
import { Segmented } from "@/web/lib/controls/segmented";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";

import { teamConversationsQuery } from "./team-queries";

type ConversationType = "lesson" | "group" | "direct" | "support";

const TYPES = [
  { value: "all", label: "Toutes" },
  { value: "lesson", label: "Séances" },
  { value: "group", label: "Groupes" },
  { value: "direct", label: "Directes" },
] as const;

type TeamConversationsPanelProps = {
  /** "support" turns the page into the support inbox. */
  isSupportInbox?: boolean;
  type?: ConversationType;
  onTypeChange?: (type: ConversationType | undefined) => void;
};

/** Every conversation, readable by the team; the support inbox is the same list, support only. */
export function TeamConversationsPanel({
  isSupportInbox = false,
  type,
  onTypeChange,
}: TeamConversationsPanelProps) {
  const shownType = isSupportInbox ? "support" : type;
  const conversations = useQuery(teamConversationsQuery(shownType));
  const [text, setText] = useState("");

  const shown =
    conversations.data?.filter((conversation) =>
      matchesText(text, conversation.title, conversation.lastMessage),
    ) ?? [];

  return (
    <Panel>
      <div className="flex flex-wrap items-center gap-2 max-sm:*:flex-1">
        <OpenDirectDialog />
        <SearchInput label="Titre ou message" onChange={setText} value={text} />
        {!isSupportInbox && onTypeChange && (
          <Segmented
            className="grow"
            label="Type"
            onChange={(next) => onTypeChange(next === "all" ? undefined : next)}
            options={TYPES}
            value={type ?? "all"}
          />
        )}
      </div>
      {conversations.isPending && <LoadingRows count={6} />}
      {conversations.isError && (
        <ErrorState error={conversations.error} onRetry={() => void conversations.refetch()} />
      )}
      {conversations.data && (
        <Section isFlush title={formatCountOf(shown.length, "conversation")}>
          {shown.length === 0 && (
            <p className="px-4 py-3 text-muted-foreground">
              {isSupportInbox ? "Aucun message au support." : "Aucune conversation ne correspond."}
            </p>
          )}
          {shown.map((conversation) => (
            <ConversationRow conversation={conversation} key={conversation.id} />
          ))}
        </Section>
      )}
    </Panel>
  );
}
