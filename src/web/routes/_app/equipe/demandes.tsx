import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { TeamRequestsPage } from "@/web/features/team";

const searchSchema = z.object({ status: z.enum(["open", "accepted", "cancelled"]).optional() });

export const Route = createFileRoute("/_app/equipe/demandes")({
  validateSearch: searchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const { status } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <TeamRequestsPage
      onStatusChange={(next) => void navigate({ search: { status: next }, replace: true })}
      status={status}
    />
  );
}
