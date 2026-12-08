import { useCanGoBack, useRouter, useRouterState } from "@tanstack/react-router";
import { ChevronLeftIcon, ChevronRightIcon } from "@/web/lib/icons";
import { useEffect, useState } from "react";

import { Button } from "@/web/lib/ui/button";

// The browser never says whether a forward step exists: we remember the furthest entry reached
// since a new page was pushed (a reload starts from where it is).
function useCanGoForward() {
  const router = useRouter();
  const index = useRouterState({ select: (state) => state.location.state.__TSR_index ?? 0 });
  const [furthest, setFurthest] = useState(index);

  useEffect(
    () =>
      router.history.subscribe(({ location, action }) => {
        const next = location.state.__TSR_index ?? 0;

        setFurthest((current) => (action.type === "PUSH" ? next : Math.max(current, next)));
      }),
    [router],
  );

  return index < furthest;
}

/** Back and forward, like the browser's, for the installed app that has no browser bar. */
export function HistoryButtons() {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const canGoForward = useCanGoForward();

  return (
    <div className="flex items-center">
      <Button
        aria-label="Page précédente"
        disabled={!canGoBack}
        onClick={() => router.history.back()}
        size="icon"
        title={canGoBack ? "Page précédente" : "Aucune page précédente"}
        variant="ghost"
      >
        <ChevronLeftIcon aria-hidden="true" />
      </Button>
      <Button
        aria-label="Page suivante"
        disabled={!canGoForward}
        onClick={() => router.history.forward()}
        size="icon"
        title={canGoForward ? "Page suivante" : "Aucune page suivante"}
        variant="ghost"
      >
        <ChevronRightIcon aria-hidden="true" />
      </Button>
    </div>
  );
}
