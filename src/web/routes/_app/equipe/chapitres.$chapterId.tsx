import { createFileRoute } from "@tanstack/react-router";

import { ChapterPage } from "@/web/features/catalog";

export const Route = createFileRoute("/_app/equipe/chapitres/$chapterId")({
  component: RouteComponent,
});

function RouteComponent() {
  const { chapterId } = Route.useParams();

  return <ChapterPage chapterId={chapterId} />;
}
