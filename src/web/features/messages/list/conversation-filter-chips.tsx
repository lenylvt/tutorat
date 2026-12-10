import { FilterChips } from "@/web/lib/controls/filter-chips";

import type { ConversationSummary } from "../message-queries";
import type { ConversationFilter } from "../messages-search";
import { isInFilter } from "./filter-conversations";

const CHIPS = [
  { value: "all", label: "Toutes" },
  { value: "unread", label: "Non lues" },
  { value: "direct", label: "Directes" },
  { value: "lesson", label: "Séances" },
  { value: "group", label: "Groupes" },
  { value: "support", label: "Équipe" },
] as const;

/** A kind the person has no conversation of is not offered. */
export function ConversationFilterChips({
  conversations,
  value,
  onChange,
}: {
  conversations: ReadonlyArray<ConversationSummary>;
  value: ConversationFilter;
  onChange: (value: ConversationFilter) => void;
}) {
  const unreadCount = conversations.filter((conversation) => conversation.isUnread).length;

  const options = CHIPS.flatMap(({ value: kind, label }) => {
    const isOffered =
      kind === "all" ||
      kind === "unread" ||
      kind === value ||
      conversations.some((conversation) => isInFilter(conversation, kind));

    return isOffered
      ? [{ value: kind, label, count: kind === "unread" ? unreadCount : undefined }]
      : [];
  });

  return (
    <FilterChips
      label="Filtrer les conversations"
      onChange={onChange}
      options={options}
      value={value}
    />
  );
}
