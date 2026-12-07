import { createFileRoute } from "@tanstack/react-router";

import { CalendarPage, calendarSearchSchema } from "@/web/features/calendar";

export const Route = createFileRoute("/_app/equipe/_gestion/calendrier")({
  validateSearch: calendarSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const { onglet } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <CalendarPage
      onTabChange={(next) => void navigate({ search: { onglet: next }, replace: true })}
      tab={onglet}
    />
  );
}
