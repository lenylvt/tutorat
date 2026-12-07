import type { Features, Settings } from "@/shared/settings";
import { sessionQuery } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";

/** Settings and feature switches live in the session every page reads: a change shows everywhere at once. */
export function useSessionConfig() {
  const settings = useOptimisticMutation({
    queryKey: sessionQuery.queryKey,
    mutationFn: async (next: Settings) => call(api.api.team.config.settings.$put({ json: next })),
    apply: (current, next) => ({ ...current, settings: next }),
    invalidate: [sessionQuery.queryKey, ["team", "dashboard"]],
  });

  const features = useOptimisticMutation({
    queryKey: sessionQuery.queryKey,
    mutationFn: async (next: Features) => call(api.api.team.config.features.$put({ json: next })),
    apply: (current, next) => ({ ...current, features: next }),
    invalidate: [sessionQuery.queryKey],
  });

  return { settings, features };
}
