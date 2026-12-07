import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { isoDateSchema } from "@/shared/calendar/iso-date";
import { TeamLessonsPage } from "@/web/features/team";

const searchSchema = z.object({ week: isoDateSchema.optional() });

export const Route = createFileRoute("/_app/equipe/seances")({
  validateSearch: searchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const { week } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <TeamLessonsPage
      onWeekChange={(next) => void navigate({ search: { week: next }, replace: true })}
      week={week}
    />
  );
}
