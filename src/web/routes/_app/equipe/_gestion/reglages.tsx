import { createFileRoute } from "@tanstack/react-router";

import { SettingsPage } from "@/web/features/admin";

export const Route = createFileRoute("/_app/equipe/_gestion/reglages")({
  component: SettingsPage,
});
