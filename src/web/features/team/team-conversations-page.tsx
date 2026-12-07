import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { ConversationRow } from "@/web/features/messages";
import { matchesText } from "@/web/lib/matches-text";
import { Page } from "@/web/lib/screen/page";
import { SearchInput } from "@/web/lib/controls/search-input";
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
  { value: "support", label: "Support" },
] as const;

type TeamConversationsPageProps = {
  /** "support" turns the page into the support inbox. */
  isSupportInbox?: boolean;
  type?: ConversationType;
  onTypeChange?: (type: ConversationType | undefined) => void;
};

/** Every conversation, readable by the team; the support inbox is the same list, support only. */
export function TeamConversationsPage({
  isSupportInbox = false,
  type,
  onTypeChange,
}: TeamConversationsPageProps) {
  const shownType = isSupportInbox ? "support" : type;
  const conversations = useQuery(teamConversationsQuery(shownType));
  const [text, setText] = useState("");

  const shown =
    conversations.data?.filter((conversation) =>
      matchesText(text, conversation.title, conversation.lastMessage),
    ) ?? [];

  return (
    <Page
      description={
        isSupportInbox
          ? "Les questions que les élèves et les tuteurs envoient à l’équipe. Vous répondez ici, signé de votre nom."
          : "Toutes les conversations des séances, des groupes et entre élèves, en lecture seule. Pour répondre à une question, allez dans Support."
      }
      title={isSupportInbox ? "Support" : "Conversations"}
    >
      <div className="flex flex-wrap gap-3">
        <SearchInput
          className="max-w-sm"
          label="Titre ou message"
          onChange={setText}
          value={text}
        />
        {!isSupportInbox && onTypeChange && (
          <Segmented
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
        <Section isFlush title={`${shown.length} conversation${shown.length > 1 ? "s" : ""}`}>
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
    </Page>
  );
}
