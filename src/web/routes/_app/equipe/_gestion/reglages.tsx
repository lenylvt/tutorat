import { createFileRoute } from "@tanstack/react-router";

import { SettingsPage, settingsSearchSchema } from "@/web/features/admin";

export const Route = createFileRoute("/_app/equipe/_gestion/reglages")({
  validateSearch: settingsSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const { onglet } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <SettingsPage
      onTabChange={(next) => void navigate({ search: { onglet: next }, replace: true })}
      tab={onglet}
    />
  );
}
