import { useSession } from "@/web/features/session";
import { Page } from "@/web/lib/screen/page";

import { ChatRequestsSection } from "./chat-requests-section";
import { ConversationList } from "./list/conversation-list";
import type { ConversationFilter } from "./messages-search";
import { NewConversationDialog } from "./new-conversation-dialog";

/** Every conversation, newest first, with the chat requests waiting on top. */
export function MessagesPage({
  filter,
  onFilterChange,
}: {
  filter: ConversationFilter;
  onFilterChange: (filter: ConversationFilter) => void;
}) {
  const { features } = useSession();

  return (
    <Page actions={features.directChats && <NewConversationDialog />} title="Messages">
      {features.directChats && <ChatRequestsSection />}
      <ConversationList filter={filter} onFilterChange={onFilterChange} />
    </Page>
  );
}
