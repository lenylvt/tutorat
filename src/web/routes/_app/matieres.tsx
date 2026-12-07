import { createFileRoute } from "@tanstack/react-router";

import { SubjectsPage } from "@/web/features/tutor";

export const Route = createFileRoute("/_app/matieres")({ component: SubjectsPage });
