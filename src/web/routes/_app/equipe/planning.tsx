import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { isoDateSchema } from "@/shared/calendar/iso-date";
import { RoomPlanningPage } from "@/web/features/rooms";

const searchSchema = z.object({ date: isoDateSchema.optional() });

export const Route = createFileRoute("/_app/equipe/planning")({
  validateSearch: searchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const { date } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <RoomPlanningPage
      date={date}
      onDateChange={(next) => void navigate({ search: { date: next }, replace: true })}
    />
  );
}
