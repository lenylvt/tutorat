import { queryOptions } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

export const agendaFeedQuery = queryOptions({
  queryKey: ["me", "agenda-feed"],
  queryFn: async () => call(api.api.agenda.feed.$get()),
});
