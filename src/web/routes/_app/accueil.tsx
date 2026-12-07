import { createFileRoute } from "@tanstack/react-router";

import { HomePage } from "@/web/features/home";

export const Route = createFileRoute("/_app/accueil")({ component: HomePage });
