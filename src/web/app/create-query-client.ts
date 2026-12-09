import { QueryClient } from "@tanstack/react-query";

/** How long a copy of the server data is kept, in memory and on the device. */
export const QUERY_CACHE_MAX_AGE = 7 * 24 * 60 * 60_000;

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
        // The live channel re-reads whatever the server changes, so coming back to a page within
        // half a minute shows what is already there without asking again.
        staleTime: 30_000,
        // As long as the saved copy: a page opened days later still draws at once, then refreshes.
        gcTime: QUERY_CACHE_MAX_AGE,
      },
    },
  });
}
