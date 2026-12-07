import { createFileRoute } from "@tanstack/react-router";

import { GroupsPage } from "@/web/features/groups";

export const Route = createFileRoute("/_app/groupes/")({ component: GroupsPage });
