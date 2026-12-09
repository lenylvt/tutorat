import { createFileRoute } from "@tanstack/react-router";

import { HomePage } from "@/web/features/home";
import { myLessonsQuery } from "@/web/features/lessons/lesson-queries";
import { visibleOpenHoursQuery } from "@/web/features/open-hours/open-hours-queries";
import { myRequestsQuery } from "@/web/features/requests/request-queries";

export const Route = createFileRoute("/_app/accueil")({
  // Not awaited: the page opens at once on what is cached; a preload starts the requests early.
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(myLessonsQuery("upcoming"));

    void context.queryClient.prefetchQuery(visibleOpenHoursQuery);

    void context.queryClient.prefetchQuery(myRequestsQuery);
  },
  component: HomePage,
});
