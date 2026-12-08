import { queryOptions } from "@tanstack/react-query";
import type { z } from "zod";

import type { roomSchema } from "@/shared/rooms";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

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

export type Room = Awaited<ReturnType<typeof fetchRooms>>["rooms"][number];
