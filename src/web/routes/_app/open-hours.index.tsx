import { createFileRoute } from "@tanstack/react-router";

import { OpenHoursPage } from "@/web/features/open-hours";
import { openHoursSearchSchema } from "@/web/features/open-hours/open-hours-search";

export const Route = createFileRoute("/_app/open-hours/")({
  validateSearch: openHoursSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const { matiere } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <OpenHoursPage
      onSubjectChange={(next) => void navigate({ search: { matiere: next }, replace: true })}
      subjectId={matiere}
    />
  );
}
