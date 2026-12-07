import { createFileRoute, redirect } from "@tanstack/react-router";

import { schoolQuery, sessionQuery } from "@/web/features/session";
import { AppShell } from "@/web/features/shell";

/** Every signed-in page: requires a session and a finished first visit, then draws the shell. */
export const Route = createFileRoute("/_app")({
  beforeLoad: async ({ context }) => {
    const { viewer } = await context.queryClient.ensureQueryData(sessionQuery);

    if (!viewer) {
      throw redirect({ to: "/connexion", replace: true });
    }

    // After the year is archived, levels move up and the class is asked again.
    const needsClass =
      viewer.classId === null &&
      viewer.level !== "alumni" &&
      viewer.roles.some((role) => role === "student" || role === "tutor");

    if (!viewer.infoAcceptedAt || !viewer.onboardedAt || needsClass) {
      throw redirect({ to: "/bienvenue", replace: true });
    }
  },
  loader: async ({ context }) => context.queryClient.ensureQueryData(schoolQuery),
  component: AppShell,
});
