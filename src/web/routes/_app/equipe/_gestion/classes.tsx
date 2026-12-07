import { createFileRoute } from "@tanstack/react-router";

import { ClassesPage } from "@/web/features/catalog";

export const Route = createFileRoute("/_app/equipe/_gestion/classes")({ component: ClassesPage });
