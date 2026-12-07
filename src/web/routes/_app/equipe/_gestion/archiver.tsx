import { createFileRoute } from "@tanstack/react-router";

import { ArchivePage } from "@/web/features/admin";

export const Route = createFileRoute("/_app/equipe/_gestion/archiver")({
  component: ArchivePage,
});
