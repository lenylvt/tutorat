import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError, toastUndo } from "@/web/lib/toast-error";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";

import { dashboardQuery } from "./dashboard-query";

/** Puts alerts away: they leave the list at the click, and the toast can bring them back. */
export function useResolveAlerts() {
  const queryClient = useQueryClient();

  const reopen = useMutation({
    mutationFn: async (ids: Array<string>) =>
      call(api.api.team.dashboard.alerts.reopen.$post({ json: { ids } })),
    onError: (error, ids) => toastError(error, () => reopen.mutate(ids)),
    onSettled: async () => queryClient.invalidateQueries(dashboardQuery),
  });

  const resolve = useOptimisticMutation({
    queryKey: dashboardQuery.queryKey,
    mutationFn: async (ids: Array<string>) =>
      call(api.api.team.dashboard.alerts.resolve.$post({ json: { ids } })),
    apply: (current, ids) => ({
      ...current,
      alerts: current.alerts.filter((alert) => !ids.includes(alert.id)),
    }),
    invalidate: [dashboardQuery.queryKey],
  });

  // The toast goes up at the click: the row is gone by then, and with it any per-call callback.
  return {
    mutate: (ids: Array<string>) => {
      resolve.mutate(ids);

      toastUndo(ids.length > 1 ? `${ids.length} alertes traitées` : "Alerte traitée", () =>
        reopen.mutate(ids),
      );
    },
  };
}
