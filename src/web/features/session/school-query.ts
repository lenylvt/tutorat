import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

async function fetchSchool() {
  return call(api.api.school.$get());
}

/** Classes, programmes, bell schedule and calendar: the reference data forms pick from. */
export const schoolQuery = queryOptions({
  queryKey: ["school"],
  queryFn: fetchSchool,
  staleTime: 5 * 60_000,
});

export type School = Awaited<ReturnType<typeof fetchSchool>>;

export function useSchool() {
  return useSuspenseQuery(schoolQuery).data;
}
