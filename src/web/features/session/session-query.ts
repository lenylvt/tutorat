import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

async function fetchSession() {
  return call(api.api.session.me.$get());
}

/** Who is signed in, their roles, the feature switches and settings. Loaded before every page. */
export const sessionQuery = queryOptions({
  queryKey: ["session"],
  queryFn: fetchSession,
  staleTime: 60_000,
});

export type Session = Awaited<ReturnType<typeof fetchSession>>;

export function useSession() {
  return useSuspenseQuery(sessionQuery).data;
}

/** The signed-in person; only used under routes that require one. */
export function useViewer() {
  const { viewer } = useSession();

  if (!viewer) {
    throw new Error("useViewer outside a signed-in route");
  }

  return viewer;
}
