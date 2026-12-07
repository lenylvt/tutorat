import { createFileRoute, redirect } from "@tanstack/react-router";

import { LoginPage } from "@/web/features/auth";
import { sessionQuery } from "@/web/features/session";

export const Route = createFileRoute("/connexion")({
  beforeLoad: async ({ context }) => {
    const { viewer } = await context.queryClient.fetchQuery(sessionQuery);

    if (viewer) {
      throw redirect({ to: "/accueil", replace: true });
    }
  },
  component: LoginPage,
});
