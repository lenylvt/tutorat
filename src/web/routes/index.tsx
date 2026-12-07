import { createFileRoute, redirect } from "@tanstack/react-router";

import { sessionQuery } from "@/web/features/session";

export const Route = createFileRoute("/")({
  beforeLoad: async ({ context }) => {
    const { viewer } = await context.queryClient.ensureQueryData(sessionQuery);

    throw redirect({ to: viewer ? "/accueil" : "/connexion", replace: true });
  },
});
