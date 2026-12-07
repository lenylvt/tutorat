import { createFileRoute, redirect } from "@tanstack/react-router";

import { JournalPage } from "@/web/features/admin";
import { sessionQuery } from "@/web/features/session";

export const Route = createFileRoute("/_app/equipe/journal")({
  beforeLoad: async ({ context }) => {
    const { viewer } = await context.queryClient.ensureQueryData(sessionQuery);

    if (!viewer?.roles.includes("admin")) {
      throw redirect({ to: "/equipe", replace: true });
    }
  },
  component: JournalPage,
});
