import { createFileRoute } from "@tanstack/react-router";

import { NewGroupPage } from "@/web/features/groups";

export const Route = createFileRoute("/_app/groupes/nouveau")({ component: NewGroupPage });
