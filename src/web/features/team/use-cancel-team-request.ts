import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastSuccess } from "@/web/lib/toast-error";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";

import { teamRequestsQuery } from "./team-queries";

type Status = "open" | "accepted" | "cancelled" | undefined;

/** The team cancels a pupil's open request; the row turns "Annulée" at the click. */
export function useCancelTeamRequest(status: Status) {
  return useOptimisticMutation({
    queryKey: teamRequestsQuery(status).queryKey,
    mutationFn: async ({ id, note }: { id: string; note: string }) =>
      call(api.api.requests[":id"].cancel.$post({ param: { id }, json: { note } })),
    apply: (requests, { id }) =>
      requests.map((request) =>
        request.id === id ? { ...request, status: "cancelled" as const } : request,
      ),
    invalidate: [["team"]],
    onSuccess: () => toastSuccess("Demande annulée", "L’élève est prévenu."),
  });
}
