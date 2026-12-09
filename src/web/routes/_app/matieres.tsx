import { createFileRoute } from "@tanstack/react-router";

import { SubjectsPage } from "@/web/features/tutor";
import { tutorChaptersQuery } from "@/web/features/tutor/tutor-queries";

export const Route = createFileRoute("/_app/matieres")({
  // Not awaited: the page opens at once on what is cached; a preload starts the requests early.
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(tutorChaptersQuery);
  },
  component: SubjectsPage,
});
