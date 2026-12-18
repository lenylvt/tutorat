import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { defaultShouldDehydrateQuery } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { persistQueryClient } from "@tanstack/react-query-persist-client";
import { del, get, set } from "idb-keyval";
import { z } from "zod";

import { readActForTarget } from "../lib/act-for-target";
import { QUERY_CACHE_MAX_AGE } from "./create-query-client";

// A new build may change what the API returns: a copy saved by another build is dropped.
const buildId = z.string().safeParse(import.meta.env.VITE_BUILD_ID);
const BUILD_ID = buildId.success ? buildId.data : "dev";

const persister = createAsyncStoragePersister({
  key: "tutorat-query-cache",
  // IndexedDB, not localStorage: no 5 MB cap and writes do not block the page.
  storage: {
    getItem: async (key) => get<string>(key),
    setItem: async (key, value: string) => set(key, value),
    removeItem: async (key) => del(key),
  },
  throttleTime: 1000,
});

/**
 * Saves the query cache on the device and puts the last copy back, so the app opens on what it
 * showed last time and refreshes in the background. Resolves once the copy is back.
 */
export async function persistQueryCache(queryClient: QueryClient) {
  // While acting for someone (one tab), nothing is saved: the device's copy is the team member's own.
  if (readActForTarget() !== null) {
    return;
  }

  const [, restored] = persistQueryClient({
    queryClient,
    persister,
    dehydrateOptions: {
      shouldDehydrateQuery: (query) =>
        query.queryKey[0] !== "magic-link" && defaultShouldDehydrateQuery(query),
    },
    maxAge: QUERY_CACHE_MAX_AGE,
    buster: BUILD_ID,
  });

  try {
    await restored;
  } catch (error) {
    // A private window may refuse IndexedDB: the app still works, from the network only.
    console.warn("Saved data unavailable.", error);
  }
}
