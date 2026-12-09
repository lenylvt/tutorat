import { createFileRoute } from "@tanstack/react-router";

import { NewGroupPage } from "@/web/features/groups";
import { newGroupSearchSchema } from "@/web/features/groups/new-group-search";

export const Route = createFileRoute("/_app/groupes/nouveau")({
  validateSearch: newGroupSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const { etape } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <NewGroupPage
      onStepChange={(next) => void navigate({ search: { etape: next } })}
      step={etape}
    />
  );
}
