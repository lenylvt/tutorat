import { ChevronDownIcon, ChevronUpIcon, SearchIcon } from "@/web/lib/icons";

import { Button } from "@/web/lib/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/web/lib/ui/input-group";

import type { ThreadSearch } from "./use-thread-search";

// The bar opens from a tap on the search button: the field is where the reader types next.
function focusField(input: HTMLInputElement | null) {
  input?.focus();
}

/** The find bar over the thread: Enter goes to the older result, Shift+Enter the newer one. */
export function ThreadSearchBar({ search }: { search: ThreadSearch }) {
  const hasQuery = search.query.trim() !== "";

  return (
    <div className="sticky top-0 z-10 flex items-center gap-2 border-b bg-background/92 px-2 py-2 backdrop-blur-md lg:px-6">
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          aria-label="Rechercher dans la conversation"
          onChange={(event) => search.setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();

              if (event.shiftKey) {
                search.newer();
              } else {
                search.older();
              }
            }

            if (event.key === "Escape") {
              event.preventDefault();

              search.close();
            }
          }}
          placeholder="Rechercher dans la conversation"
          ref={focusField}
          type="search"
          value={search.query}
        />
        {hasQuery && (
          <InputGroupAddon align="inline-end">
            <span aria-live="polite" className="text-muted-foreground text-xs tabular-nums">
              {search.count === 0 ? "Aucun message" : `${search.index + 1} sur ${search.count}`}
            </span>
            {search.count > 1 && (
              <>
                <Button
                  aria-label="Résultat plus ancien"
                  onClick={search.older}
                  size="icon-xs"
                  variant="ghost"
                >
                  <ChevronUpIcon aria-hidden="true" />
                </Button>
                <Button
                  aria-label="Résultat plus récent"
                  onClick={search.newer}
                  size="icon-xs"
                  variant="ghost"
                >
                  <ChevronDownIcon aria-hidden="true" />
                </Button>
              </>
            )}
          </InputGroupAddon>
        )}
      </InputGroup>
      <Button onClick={search.close} variant="ghost">
        Fermer
      </Button>
    </div>
  );
}
