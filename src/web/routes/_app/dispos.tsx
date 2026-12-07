import { createFileRoute } from "@tanstack/react-router";

import { AvailabilityPage } from "@/web/features/tutor";

export const Route = createFileRoute("/_app/dispos")({ component: AvailabilityPage });
