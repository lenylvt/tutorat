import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { isTeam } from "@/shared/roles";
import { sessionQuery } from "@/web/features/session";

export const Route = createFileRoute("/_app/equipe")({
  beforeLoad: async ({ context }) => {
    const { viewer } = await context.queryClient.ensureQueryData(sessionQuery);

    if (!viewer || !isTeam(viewer.roles)) {
      throw redirect({ to: "/accueil", replace: true });
    }
  },
  component: Outlet,
});
