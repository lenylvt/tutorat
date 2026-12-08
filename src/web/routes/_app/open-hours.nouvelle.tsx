import { createFileRoute } from "@tanstack/react-router";

import { NewOpenHourPage } from "@/web/features/open-hours";

export const Route = createFileRoute("/_app/open-hours/nouvelle")({ component: NewOpenHourPage });
