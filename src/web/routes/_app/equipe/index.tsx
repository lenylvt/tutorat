import { createFileRoute } from "@tanstack/react-router";

import { TeamDashboardPage } from "@/web/features/team";

export const Route = createFileRoute("/_app/equipe/")({ component: TeamDashboardPage });
