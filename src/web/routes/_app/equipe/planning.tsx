import { createFileRoute } from "@tanstack/react-router";

import { RoomPlanningPage } from "@/web/features/rooms";
import { planningSearchSchema } from "@/web/features/rooms/planning-search";

export const Route = createFileRoute("/_app/equipe/planning")({
  validateSearch: planningSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <RoomPlanningPage
      onSearchChange={(next) => void navigate({ search: next, replace: true })}
      search={search}
    />
  );
}
