import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { TeamConversationsPage } from "@/web/features/team";

const searchSchema = z.object({
  type: z.enum(["lesson", "group", "direct", "support"]).optional(),
});

export const Route = createFileRoute("/_app/equipe/conversations")({
  validateSearch: searchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const { type } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <TeamConversationsPage
      onTypeChange={(next) => void navigate({ search: { type: next }, replace: true })}
      type={type}
    />
  );
}
