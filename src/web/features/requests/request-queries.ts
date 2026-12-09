import { queryOptions } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

async function fetchMine() {
  return call(api.api.requests.mine.$get());
}

async function fetchSlots(chapterId: string) {
  return call(api.api.requests.slots.$get({ query: { chapterId } }));
}

async function fetchTutors(chapterId: string) {
  return call(api.api.requests.tutors.$get({ query: { chapterId } }));
}

export const myRequestsQuery = queryOptions({ queryKey: ["requests", "mine"], queryFn: fetchMine });

/** Slots in this week and the next three where at least one tutor of the chapter is free. */
export const openSlotsQuery = (chapterId: string) =>
  queryOptions({
    queryKey: ["requests", "slots", chapterId],
    queryFn: async () => fetchSlots(chapterId),
    enabled: chapterId !== "",
  });

export const chapterTutorsQuery = (chapterId: string) =>
  queryOptions({
    queryKey: ["requests", "tutors", chapterId],
    queryFn: async () => fetchTutors(chapterId),
    enabled: chapterId !== "",
  });

export type MyRequest = Awaited<ReturnType<typeof fetchMine>>[number];

export type OpenSlot = Awaited<ReturnType<typeof fetchSlots>>[number];

export type ChapterTutor = Awaited<ReturnType<typeof fetchTutors>>[number];
