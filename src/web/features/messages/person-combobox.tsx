import { useQuery } from "@tanstack/react-query";
import { SearchIcon } from "@/web/lib/icons";
import { useDeferredValue, useState } from "react";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import {
  Combobox,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
  ComboboxStatus,
} from "@/web/lib/ui/combobox";

async function searchPeople(query: string, role: "student" | "tutor" | undefined) {
  return call(api.api.people.search.$get({ query: role ? { q: query, role } : { q: query } }));
}

export type FoundPerson = Awaited<ReturnType<typeof searchPeople>>[number];

type PersonComboboxProps = {
  role?: "student" | "tutor";
  onPick: (person: FoundPerson) => void;
  label?: string;
};

/**
 * Type a name and pick the person. People already met in a lesson come first, and are suggested
 * before anything is typed. The field empties after each pick, ready for the next one.
 */
export function PersonCombobox({
  role,
  onPick,
  label = "Chercher une personne",
}: PersonComboboxProps) {
  const [text, setText] = useState("");
  const query = useDeferredValue(text.trim());
  const isTyping = query.length >= 2;

  const results = useQuery({
    queryKey: ["people", "search", isTyping ? query : "", role],
    queryFn: async () => searchPeople(isTyping ? query : "", role),
  });

  const people = results.data ?? [];

  return (
    <Combobox<FoundPerson>
      filter={null}
      inputValue={text}
      isItemEqualToValue={(item, value) => item.id === value.id}
      itemToStringLabel={(person) => person.name}
      items={people}
      onInputValueChange={(next, { reason }) => {
        // A pick writes the name into the field; it empties instead, ready for the next one.
        if (reason !== "item-press") {
          setText(next);
        }
      }}
      onValueChange={(person) => {
        if (person) {
          onPick(person);
        }

        setText("");
      }}
      value={null}
    >
      <ComboboxInput
        aria-label={label}
        className="pointer-coarse:text-[16px]"
        placeholder="Prénom ou nom"
        showTrigger={false}
        startAddon={<SearchIcon />}
      />
      <ComboboxPopup>
        <ComboboxStatus>
          {results.isFetching && people.length === 0 ? "Recherche…" : null}
        </ComboboxStatus>
        <ComboboxEmpty>
          {results.isFetching
            ? null
            : isTyping
              ? "Personne ne correspond."
              : "Tapez deux lettres d’un nom."}
        </ComboboxEmpty>
        <ComboboxList>
          {(person: FoundPerson) => (
            <ComboboxItem key={person.id} value={person}>
              <span className="flex min-w-0 items-baseline gap-2">
                <span className="truncate font-medium">{person.name}</span>
                {person.classCode && (
                  <span className="shrink-0 text-muted-foreground">({person.classCode})</span>
                )}
                {person.hasMet && (
                  <span className="ms-auto shrink-0 text-muted-foreground text-sm">
                    Déjà vu en séance
                  </span>
                )}
              </span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxPopup>
    </Combobox>
  );
}
