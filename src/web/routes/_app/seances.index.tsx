import { createFileRoute } from "@tanstack/react-router";

import { LessonsPage } from "@/web/features/lessons";

export const Route = createFileRoute("/_app/seances/")({ component: LessonsPage });
