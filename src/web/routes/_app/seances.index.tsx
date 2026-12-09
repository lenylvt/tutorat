import { createFileRoute } from "@tanstack/react-router";

import { LessonsPage } from "@/web/features/lessons";
import { myLessonsQuery } from "@/web/features/lessons/lesson-queries";
import { lessonsSearchSchema } from "@/web/features/lessons/lessons-search";

export const Route = createFileRoute("/_app/seances/")({
  validateSearch: lessonsSearchSchema,
  loaderDeps: ({ search }) => ({ onglet: search.onglet }),
  // Not awaited: the page opens at once on what is cached; a preload starts the requests early.
  loader: ({ context, deps }) => {
    void context.queryClient.prefetchQuery(
      myLessonsQuery(deps.onglet === "passees" ? "past" : "upcoming"),
    );
  },
  component: RouteComponent,
});

function RouteComponent() {
  const { onglet } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <LessonsPage
      onTabChange={(next) => void navigate({ search: { onglet: next }, replace: true })}
      tab={onglet}
    />
  );
}
