import { createFileRoute } from "@tanstack/react-router";

import { OpenHoursPage } from "@/web/features/open-hours";
import { openHoursSearchSchema } from "@/web/features/open-hours/open-hours-search";
import { visibleOpenHoursQuery } from "@/web/features/open-hours/open-hours-queries";

export const Route = createFileRoute("/_app/open-hours/")({
  validateSearch: openHoursSearchSchema,
  // Not awaited: the page opens at once on what is cached; a preload starts the requests early.
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(visibleOpenHoursQuery);
  },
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
