import { useQuery } from "@tanstack/react-query";
import { SearchIcon } from "lucide-react";
import { useDeferredValue, useState } from "react";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/web/lib/ui/input-group";

export type FoundPerson = { id: string; name: string; classCode: string | null };

type PeopleSearchProps = {
  role?: "student" | "tutor";
  onPick: (person: FoundPerson) => void;
  label?: string;
};

/** Type two letters of a name, then pick the person. */
export function PeopleSearch({ role, onPick, label = "Chercher une personne" }: PeopleSearchProps) {
  const [text, setText] = useState("");
  const query = useDeferredValue(text.trim());

  const results = useQuery({
    queryKey: ["people", "search", query, role],
    queryFn: async () =>
      call(api.api.people.search.$get({ query: role ? { q: query, role } : { q: query } })),
    enabled: query.length >= 2,
  });

  return (
    <div className="flex flex-col gap-2">
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          aria-label={label}
          onChange={(event) => setText(event.target.value)}
          placeholder="Prénom ou nom"
          type="search"
          value={text}
        />
      </InputGroup>
      {query.length >= 2 && results.data?.length === 0 && (
        <p className="text-muted-foreground text-sm">Personne ne correspond.</p>
      )}
      <ul className="flex flex-col">
        {results.data?.map((person) => (
          <li key={person.id}>
            <button
              className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left hover:bg-accent/50 focus-visible:bg-accent/50 focus-visible:outline-none"
              onClick={() => onPick(person)}
              type="button"
            >
              <span className="font-medium">{person.name}</span>
              {person.classCode && (
                <span className="text-muted-foreground">({person.classCode})</span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
