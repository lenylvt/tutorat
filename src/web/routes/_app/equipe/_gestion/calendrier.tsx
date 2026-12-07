import { createFileRoute } from "@tanstack/react-router";

import { CalendarPage } from "@/web/features/calendar";

export const Route = createFileRoute("/_app/equipe/_gestion/calendrier")({
  component: CalendarPage,
});
