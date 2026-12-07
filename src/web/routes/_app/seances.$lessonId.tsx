import { createFileRoute } from "@tanstack/react-router";

import { LessonPage } from "@/web/features/lessons";

export const Route = createFileRoute("/_app/seances/$lessonId")({ component: RouteComponent });

function RouteComponent() {
  const { lessonId } = Route.useParams();

  return <LessonPage lessonId={lessonId} />;
}
