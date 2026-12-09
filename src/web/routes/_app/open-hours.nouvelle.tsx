import { createFileRoute } from "@tanstack/react-router";

import { NewOpenHourPage } from "@/web/features/open-hours";
import { newOpenHourSearchSchema } from "@/web/features/open-hours/new-open-hour-search";

export const Route = createFileRoute("/_app/open-hours/nouvelle")({
  validateSearch: newOpenHourSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const { etape } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <NewOpenHourPage
      onStepChange={(next) => void navigate({ search: { etape: next } })}
      step={etape}
    />
  );
}
