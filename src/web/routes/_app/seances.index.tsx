import { createFileRoute } from "@tanstack/react-router";

import { LessonsPage } from "@/web/features/lessons";
import { lessonsSearchSchema } from "@/web/features/lessons/lessons-search";

export const Route = createFileRoute("/_app/seances/")({
  validateSearch: lessonsSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const { onglet } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <LessonsPage
      onTabChange={(next) => void navigate({ search: { onglet: next }, replace: true })}
      tab={onglet}
    />
  );
}
