import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";

import { roomPlanningQuery } from "./room-queries";

export type Placement = { lessonId: string; roomId: string; periodNumber: number };

/** Moves a lesson to another room or period: the card lands at once, and goes back if refused. */
export function useMoveLesson(date: string) {
  const query = roomPlanningQuery(date);

  return useOptimisticMutation({
    queryKey: query.queryKey,
    mutationFn: async ({ lessonId, roomId, periodNumber }: Placement) =>
      call(
        api.api.lessons[":id"].placement.$patch({
          param: { id: lessonId },
          json: { roomId, periodNumber },
        }),
      ),
    apply: (current, { lessonId, roomId, periodNumber }) => ({
      ...current,
      lessons: current.lessons.map((lesson) =>
        lesson.id === lessonId
          ? {
              ...lesson,
              roomId,
              periodNumber,
              isRoomPending: false,
              roomName: current.rooms.find((room) => room.id === roomId)?.name ?? lesson.roomName,
            }
          : lesson,
      ),
    }),
    invalidate: [query.queryKey, ["lessons"], ["team", "lessons"]],
  });
}
