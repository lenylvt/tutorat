import { queryOptions } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

async function fetchMine() {
  return call(api.api.groups.mine.$get());
}

async function fetchGroup(id: string) {
  return call(api.api.groups[":id"].$get({ param: { id } }));
}

export const myGroupsQuery = queryOptions({ queryKey: ["groups", "mine"], queryFn: fetchMine });

export const groupQuery = (id: string) =>
  queryOptions({ queryKey: ["groups", id], queryFn: async () => fetchGroup(id) });

export type GroupSummary = Awaited<ReturnType<typeof fetchMine>>[number];

export type GroupDetail = Awaited<ReturnType<typeof fetchGroup>>;
