import { FilterChips } from "@/web/lib/controls/filter-chips";

import type { ExchangesSearch } from "./exchanges-search";

// One row mixing states and kinds: one choice at a time reads faster than two rows of filters.
const CONVERSATION_CHIPS = [
  { value: "all", label: "Toutes" },
  { value: "awaiting", label: "À répondre" },
  { value: "lesson", label: "Séances" },
  { value: "group", label: "Groupes" },
  { value: "direct", label: "Directes" },
  { value: "support", label: "Support" },
  { value: "archived", label: "Archivées" },
  { value: "deleted", label: "Supprimées" },
] as const;

const SUPPORT_CHIPS = [
  { value: "all", label: "Toutes" },
  { value: "awaiting", label: "À répondre" },
  { value: "archived", label: "Archivées" },
  { value: "deleted", label: "Supprimées" },
] as const;

type Chip = (typeof CONVERSATION_CHIPS)[number]["value"];

function searchFor(chip: Chip, onglet: ExchangesSearch["onglet"]) {
  if (chip === "all") {
    return { onglet } satisfies ExchangesSearch;
  }

  return chip === "awaiting" || chip === "archived" || chip === "deleted"
    ? ({ onglet, etat: chip } satisfies ExchangesSearch)
    : ({ onglet, type: chip } satisfies ExchangesSearch);
}

/** The filter of the team's conversation lists, kept in the URL. */
export function TeamConversationChips({
  isSupportInbox,
  search,
  onSearchChange,
}: {
  isSupportInbox: boolean;
  search: ExchangesSearch;
  onSearchChange: (search: ExchangesSearch) => void;
}) {
  const chosen: Chip = search.etat ?? (isSupportInbox ? "all" : (search.type ?? "all"));

  return (
    <FilterChips<Chip>
      label="Filtrer les conversations"
      onChange={(chip) => onSearchChange(searchFor(chip, search.onglet))}
      options={isSupportInbox ? SUPPORT_CHIPS : CONVERSATION_CHIPS}
      value={chosen}
    />
  );
}
