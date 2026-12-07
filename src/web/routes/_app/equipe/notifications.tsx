import { createFileRoute } from "@tanstack/react-router";

import { BroadcastPage } from "@/web/features/admin";

export const Route = createFileRoute("/_app/equipe/notifications")({ component: BroadcastPage });
