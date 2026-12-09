import { createFileRoute } from "@tanstack/react-router";

import { LessonPage } from "@/web/features/lessons";
import { TeamLessonActions } from "@/web/features/team-booking";

export const Route = createFileRoute("/_app/seances/$lessonId")({ component: RouteComponent });

function RouteComponent() {
  const { lessonId } = Route.useParams();

  return (
    <LessonPage lessonId={lessonId} teamTools={(lesson) => <TeamLessonActions lesson={lesson} />} />
  );
}
