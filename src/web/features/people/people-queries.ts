import { queryOptions } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

async function fetchDirectory() {
  return call(api.api.team.people.$get());
}

async function fetchPerson(id: string) {
  return call(api.api.team.people[":id"].$get({ param: { id } }));
}

export const peopleQuery = queryOptions({ queryKey: ["team", "people"], queryFn: fetchDirectory });

export const personQuery = (id: string) =>
  queryOptions({ queryKey: ["team", "people", id], queryFn: async () => fetchPerson(id) });

export type Person = Awaited<ReturnType<typeof fetchDirectory>>[number];

export type PersonFile = Awaited<ReturnType<typeof fetchPerson>>;
