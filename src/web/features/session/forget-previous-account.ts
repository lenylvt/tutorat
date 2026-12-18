import { hashKey } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { sessionQuery } from "./session-query";

const SESSION_HASH = hashKey(sessionQuery.queryKey);

const signedInSchema = z.object({ viewer: z.object({ id: z.string() }).nullable() });

function viewerIdOf(session: unknown) {
  const parsed = signedInSchema.safeParse(session);

  return parsed.success ? (parsed.data.viewer?.id ?? null) : undefined;
}

/**
 * Query keys do not name the person, and the cache is saved on the device: once the session says
 * someone else (or no one) is signed in, every other query goes, so no screen shows the previous
 * account's data, even for an instant.
 */
export function forgetPreviousAccount(queryClient: QueryClient) {
  let viewerId = viewerIdOf(queryClient.getQueryData(sessionQuery.queryKey));

  return queryClient.getQueryCache().subscribe((event) => {
    if (event.type !== "updated" || event.query.queryHash !== SESSION_HASH) {
      return;
    }

    const next = viewerIdOf(event.query.state.data);

    if (next === undefined || next === viewerId) {
      return;
    }

    const previous = viewerId;

    viewerId = next;

    if (previous !== undefined) {
      queryClient.removeQueries({
        predicate: (query) => {
          // The link itself refreshes the session. Cancelling it here strands its observer before redirect.
          const isVerifying =
            query.queryKey[0] === "magic-link" && query.state.fetchStatus === "fetching";

          return query.queryHash !== SESSION_HASH && !isVerifying;
        },
      });
    }
  });
}
