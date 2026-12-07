import { createFileRoute } from "@tanstack/react-router";

import { PlanningPage } from "@/web/features/tutor";

export const Route = createFileRoute("/_app/planning")({ component: PlanningPage });
