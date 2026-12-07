import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { canAdminister } from "@/shared/roles";
import { sessionQuery } from "@/web/features/session";

/** The school's data (programmes, calendar, classes, rooms, settings): staff and admin only; référents follow, they don't manage. */
export const Route = createFileRoute("/_app/equipe/_gestion")({
  beforeLoad: async ({ context }) => {
    const { viewer } = await context.queryClient.ensureQueryData(sessionQuery);

    if (!viewer || !canAdminister(viewer.roles)) {
      throw redirect({ to: "/equipe", replace: true });
    }
  },
  component: Outlet,
});
