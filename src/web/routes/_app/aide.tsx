import { createFileRoute } from "@tanstack/react-router";

import { AskHelpPage } from "@/web/features/requests";

export const Route = createFileRoute("/_app/aide")({ component: AskHelpPage });
