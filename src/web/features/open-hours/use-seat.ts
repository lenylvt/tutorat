import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastSuccess, toastUndo } from "@/web/lib/toast-error";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";

import { visibleOpenHoursQuery } from "./open-hours-queries";

type SeatChange = { lessonId: string; isJoining: boolean };

/** Takes or gives back a place at once; leaving offers to take it back rather than asking first. */
export function useSeat() {
  const seat = useOptimisticMutation({
    queryKey: visibleOpenHoursQuery.queryKey,
    mutationFn: async ({ lessonId, isJoining }: SeatChange) => {
      const param = { param: { id: lessonId } };

      await call(
        isJoining
          ? api.api["open-hours"][":id"].seat.$post(param)
          : api.api["open-hours"][":id"].seat.$delete(param),
      );

      return { lessonId, isJoining };
    },
    apply: (cards, { lessonId, isJoining }) =>
      cards.map((card) =>
        card.id === lessonId
          ? { ...card, isSignedUp: isJoining, seatsTaken: card.seatsTaken + (isJoining ? 1 : -1) }
          : card,
      ),
    invalidate: [["open-hours"], ["lessons"], ["conversations"]],
    onSuccess: ({ lessonId, isJoining }) => {
      if (isJoining) {
        toastSuccess("Vous êtes inscrit", "La séance est dans Mes séances.");

        return;
      }

      toastUndo("Vous n’êtes plus inscrit", () => seat.mutate({ lessonId, isJoining: true }));
    },
  });

  return seat;
}
