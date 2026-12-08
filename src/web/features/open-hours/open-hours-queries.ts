import { queryOptions } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

async function fetchVisible() {
  return call(api.api["open-hours"].$get());
}

async function fetchMine() {
  return call(api.api["open-hours"].mine.$get());
}

type RoomSlot = { date: string; periodNumber: number; periodCount: number };

/** What a student may join. */
export const visibleOpenHoursQuery = queryOptions({
  queryKey: ["open-hours", "visible"],
  queryFn: fetchVisible,
});

/** A teacher's own upcoming Open Hours. */
export const myOpenHoursQuery = queryOptions({
  queryKey: ["open-hours", "mine"],
  queryFn: fetchMine,
});

/** Rooms open to the teacher on a slot, with the places left. */
export const openHourRoomsQuery = (slot: RoomSlot) =>
  queryOptions({
    queryKey: ["open-hours", "rooms", slot.date, slot.periodNumber, slot.periodCount],
    queryFn: async () =>
      call(
        api.api["open-hours"].rooms.$get({
          query: {
            date: slot.date,
            periodNumber: String(slot.periodNumber),
            periodCount: String(slot.periodCount),
          },
        }),
      ),
  });

export type OpenHourCard = Awaited<ReturnType<typeof fetchVisible>>[number];
