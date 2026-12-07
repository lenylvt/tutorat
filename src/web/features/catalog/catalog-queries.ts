import { queryOptions } from "@tanstack/react-query";

import { schoolQuery } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";

async function fetchCatalog() {
  return call(api.api.team.catalog.$get());
}

export const catalogQuery = queryOptions({ queryKey: ["team", "catalog"], queryFn: fetchCatalog });

export const chapterQuery = (id: string) =>
  queryOptions({
    queryKey: ["team", "catalog", "chapters", id],
    queryFn: async () => call(api.api.team.catalog.chapters[":id"].$get({ param: { id } })),
  });

export type Catalog = Awaited<ReturnType<typeof fetchCatalog>>;

/** A catalog change shows at once, then the team's catalog and the school data every form reads are refreshed. */
export function useCatalogMutation<Input, Output>(
  mutationFn: (input: Input) => Promise<Output>,
  apply: (catalog: Catalog, input: Input) => Catalog,
) {
  return useOptimisticMutation({
    queryKey: catalogQuery.queryKey,
    mutationFn,
    apply,
    invalidate: [["team", "catalog"], schoolQuery.queryKey],
  });
}
