import { createFileRoute } from "@tanstack/react-router";

import { AvailabilityPage } from "@/web/features/tutor";
import { availabilityQuery } from "@/web/features/tutor/tutor-queries";

export const Route = createFileRoute("/_app/dispos")({
  // Not awaited: the page opens at once on what is cached; a preload starts the requests early.
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(availabilityQuery);
  },
  component: AvailabilityPage,
});
