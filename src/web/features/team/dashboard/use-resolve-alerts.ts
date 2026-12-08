import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";

import { dashboardQuery } from "./dashboard-query";

/** Puts alerts away: they leave the list at the click. */
export function useResolveAlerts() {
  return useOptimisticMutation({
    queryKey: dashboardQuery.queryKey,
    mutationFn: async (ids: Array<string>) =>
      call(api.api.team.dashboard.alerts.resolve.$post({ json: { ids } })),
    apply: (current, ids) => ({
      ...current,
      alerts: current.alerts.filter((alert) => !ids.includes(alert.id)),
    }),
    invalidate: [dashboardQuery.queryKey],
  });
}
