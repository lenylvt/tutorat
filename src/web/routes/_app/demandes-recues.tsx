import { createFileRoute } from "@tanstack/react-router";

import { InboxPage } from "@/web/features/inbox";

export const Route = createFileRoute("/_app/demandes-recues")({ component: InboxPage });
