import { createFileRoute } from "@tanstack/react-router";

import { FilesPage } from "@/web/features/files";

export const Route = createFileRoute("/_app/fichiers")({ component: FilesPage });
