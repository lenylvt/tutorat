import { useQuery } from "@tanstack/react-query";
import { MessagesSquareIcon } from "@/web/lib/icons";
import { useState } from "react";

import { useSession, useViewer } from "@/web/features/session";
import { isTeam } from "@/shared/roles";
import { SearchInput } from "@/web/lib/controls/search-input";
import { matchesText } from "@/web/lib/matches-text";
import { Page } from "@/web/lib/screen/page";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";

import { ChatRequestsSection } from "./chat-requests-section";
import { ConversationRow } from "./conversation-row";
import { conversationsQuery } from "./message-queries";
import type { ConversationSummary } from "./message-queries";
import { NewConversationDialog } from "./new-conversation-dialog";
import { SupportRow } from "./support-row";

function isOwnSupport(conversation: ConversationSummary, viewerId: string) {
  return conversation.type === "support" && conversation.ownerId === viewerId;
}

/** Every conversation, newest first, with the chat requests waiting on top. */
export function MessagesPage() {
  const { features } = useSession();
  const viewer = useViewer();
  const conversations = useQuery(conversationsQuery);
  const [text, setText] = useState("");
  const all = conversations.data ?? [];

  // The thread with the team stays on top, however old its last message.
  const shown = all
    .filter((conversation) => matchesText(text, conversation.title, conversation.lastMessage ?? ""))
    .toSorted((a, b) => Number(isOwnSupport(b, viewer.id)) - Number(isOwnSupport(a, viewer.id)));

  const hasSupport = all.some((conversation) => conversation.type === "support");

  // The team answers support threads from its own inbox, so it never writes to itself here.
  const showSupportRow =
    features.supportChat && !isTeam(viewer.roles) && !hasSupport && text === "";

  return (
    <Page actions={features.directChats && <NewConversationDialog />} title="Messages">
      {features.directChats && <ChatRequestsSection />}
      {all.length > 5 && (
        <SearchInput label="Chercher une conversation" onChange={setText} value={text} />
      )}
      {conversations.isPending && <LoadingRows count={5} />}
      {conversations.isError && (
        <ErrorState error={conversations.error} onRetry={() => void conversations.refetch()} />
      )}
      {conversations.data && (
        <div className="flex flex-col divide-y overflow-hidden rounded-2xl border bg-card">
          {showSupportRow && <SupportRow />}
          {shown.map((conversation) => (
            <ConversationRow conversation={conversation} key={conversation.id} />
          ))}
          {all.length === 0 && (
            <EmptyState
              description="Chaque séance et chaque groupe a sa conversation : elles apparaîtront ici."
              icon={MessagesSquareIcon}
              title="Aucune conversation"
            />
          )}
          {all.length > 0 && shown.length === 0 && (
            <p className="px-4 py-6 text-center text-muted-foreground">
              Aucune conversation ne correspond.
            </p>
          )}
        </div>
      )}
    </Page>
  );
}
