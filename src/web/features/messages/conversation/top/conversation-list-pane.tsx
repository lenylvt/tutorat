import { useState } from "react";

import { ConversationList } from "../../list/conversation-list";
import type { ConversationFilter } from "../../messages-search";

/** The conversations beside the open one, on a wide screen: switch without going back. */
export function ConversationListPane({ currentId }: { currentId: string }) {
  const [filter, setFilter] = useState<ConversationFilter>("all");

  return (
    <nav
      aria-label="Conversations"
      className="sticky top-0 flex h-[calc(100dvh-(--spacing(14)))] w-80 shrink-0 flex-col gap-3 overflow-y-auto overscroll-contain border-e p-3"
    >
      <h2 className="px-1 font-semibold text-lg">Messages</h2>
      <ConversationList currentId={currentId} filter={filter} onFilterChange={setFilter} />
    </nav>
  );
}
