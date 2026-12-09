import { createFileRoute } from "@tanstack/react-router";

import { LessonPage } from "@/web/features/lessons";
import { TeamLessonActions } from "@/web/features/team-booking";
import { lessonQuery } from "@/web/features/lessons/lesson-queries";

export const Route = createFileRoute("/_app/seances/$lessonId")({
  // Not awaited: the page opens at once on what is cached; a preload starts the requests early.
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(lessonQuery(params.lessonId));
  },
  component: RouteComponent,
});

function RouteComponent() {
  const { lessonId } = Route.useParams();

  return (
    <LessonPage lessonId={lessonId} teamTools={(lesson) => <TeamLessonActions lesson={lesson} />} />
  );
}
