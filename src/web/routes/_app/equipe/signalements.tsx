import { createFileRoute } from "@tanstack/react-router";

import { TeamReportsPage } from "@/web/features/team";

export const Route = createFileRoute("/_app/equipe/signalements")({ component: TeamReportsPage });
