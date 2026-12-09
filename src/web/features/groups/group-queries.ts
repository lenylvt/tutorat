import { queryOptions } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

async function fetchMine() {
  return call(api.api.groups.mine.$get());
}

async function fetchGroup(id: string) {
  return call(api.api.groups[":id"].$get({ param: { id } }));
}

async function fetchBusy(groupId: string | null) {
  return call(api.api.groups.busy.$get({ query: groupId ? { groupId } : {} }));
}

/** The periods the group's tutor already teaches over the coming weeks, its own lessons left out. */
export const groupBusyQuery = (groupId: string | null) =>
  queryOptions({
    queryKey: ["groups", "busy", groupId],
    queryFn: async () => fetchBusy(groupId),
  });

export const myGroupsQuery = queryOptions({ queryKey: ["groups", "mine"], queryFn: fetchMine });

export const groupQuery = (id: string) =>
  queryOptions({ queryKey: ["groups", id], queryFn: async () => fetchGroup(id) });

export type GroupSummary = Awaited<ReturnType<typeof fetchMine>>[number];

export type GroupDetail = Awaited<ReturnType<typeof fetchGroup>>;
