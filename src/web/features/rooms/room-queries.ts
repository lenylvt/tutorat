import { queryOptions } from "@tanstack/react-query";
import type { z } from "zod";
import { pendingId } from "@/web/lib/pending-id";

import type { roomSchema } from "@/shared/rooms";
import { schoolQuery } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";

const rooms = api.api.rooms;

async function fetchRooms() {
  return call(rooms.$get());
}

async function fetchPlanning(date: string) {
  return call(rooms.planning.$get({ query: { date } }));
}

export const roomsQuery = queryOptions({ queryKey: ["rooms"], queryFn: fetchRooms });

export const roomQuery = (id: string) =>
  queryOptions({
    queryKey: ["rooms", id],
    queryFn: async () => call(rooms[":id"].$get({ param: { id } })),
  });

export const roomPlanningQuery = (date: string) =>
  queryOptions({ queryKey: ["rooms", "planning", date], queryFn: async () => fetchPlanning(date) });

export type RoomDraft = z.infer<typeof roomSchema>;

export type RoomPlanning = Awaited<ReturnType<typeof fetchPlanning>>;

/** Rooms are added and corrected from the list; the change shows at once. */
export function useRoomMutations() {
  const invalidate = [["rooms"], schoolQuery.queryKey];

  const create = useOptimisticMutation({
    queryKey: roomsQuery.queryKey,
    mutationFn: async (draft: RoomDraft) => call(rooms.$post({ json: draft })),
    apply: (current, draft) => ({
      ...current,
      rooms: [
        ...current.rooms.map((room) => (draft.isDefault ? { ...room, isDefault: false } : room)),
        { ...draft, id: pendingId() },
      ],
    }),
    invalidate,
  });

  const update = useOptimisticMutation({
    queryKey: roomsQuery.queryKey,
    mutationFn: async ({ id, ...draft }: RoomDraft & { id: string }) =>
      call(rooms[":id"].$patch({ param: { id }, json: draft })),
    apply: (current, { id, ...draft }) => ({
      ...current,
      rooms: current.rooms.map((room) =>
        room.id === id
          ? { ...room, ...draft }
          : draft.isDefault
            ? { ...room, isDefault: false }
            : room,
      ),
    }),
    invalidate,
  });

  const remove = useOptimisticMutation({
    queryKey: roomsQuery.queryKey,
    mutationFn: async (id: string) => call(rooms[":id"].$delete({ param: { id } })),
    apply: (current, id) => ({ ...current, rooms: current.rooms.filter((room) => room.id !== id) }),
    invalidate,
  });

  return { create, update, remove };
}
