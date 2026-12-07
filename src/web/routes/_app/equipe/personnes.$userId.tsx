import { createFileRoute } from "@tanstack/react-router";

import { PersonPage, personSearchSchema } from "@/web/features/people";

export const Route = createFileRoute("/_app/equipe/personnes/$userId")({
  validateSearch: personSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const { userId } = Route.useParams();
  const { onglet } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <PersonPage
      onTabChange={(next) => void navigate({ search: { onglet: next }, replace: true })}
      tab={onglet}
      userId={userId}
    />
  );
}
