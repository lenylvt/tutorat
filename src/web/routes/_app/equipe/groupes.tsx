import { createFileRoute } from "@tanstack/react-router";

import { TeamGroupsPage } from "@/web/features/team";

export const Route = createFileRoute("/_app/equipe/groupes")({ component: TeamGroupsPage });
