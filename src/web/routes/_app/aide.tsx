import { createFileRoute } from "@tanstack/react-router";

import { AskHelpPage } from "@/web/features/requests";
import { askHelpSearchSchema } from "@/web/features/requests/ask-help-search";

export const Route = createFileRoute("/_app/aide")({
  validateSearch: askHelpSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const { etape } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <AskHelpPage onStepChange={(next) => void navigate({ search: { etape: next } })} step={etape} />
  );
}
