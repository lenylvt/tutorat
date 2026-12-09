import { createFileRoute } from "@tanstack/react-router";

import { PersonPage } from "@/web/features/people";
import { personSearchSchema } from "@/web/features/people/person-search";
import { personQuery } from "@/web/features/people/people-queries";

export const Route = createFileRoute("/_app/equipe/personnes/$userId")({
  validateSearch: personSearchSchema,
  // Not awaited: the page opens at once on what is cached; a preload starts the requests early.
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(personQuery(params.userId));
  },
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
