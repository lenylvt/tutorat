import { createFileRoute } from "@tanstack/react-router";

import { PlanningPage } from "@/web/features/tutor";
import { myLessonsQuery } from "@/web/features/lessons/lesson-queries";

export const Route = createFileRoute("/_app/planning")({
  // Not awaited: the page opens at once on what is cached; a preload starts the requests early.
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(myLessonsQuery("upcoming"));
  },
  component: PlanningPage,
});
