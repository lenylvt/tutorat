import { createFileRoute } from "@tanstack/react-router";

import { RoomsPage } from "@/web/features/rooms";

export const Route = createFileRoute("/_app/equipe/_gestion/salles/")({ component: RoomsPage });
