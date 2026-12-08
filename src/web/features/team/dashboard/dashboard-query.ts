import { queryOptions } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

async function fetchDashboard() {
  return call(api.api.team.dashboard.$get());
}

export type Dashboard = Awaited<ReturnType<typeof fetchDashboard>>;

export const dashboardQuery = queryOptions({
  queryKey: ["team", "dashboard"],
  queryFn: fetchDashboard,
  refetchInterval: 60_000,
});
