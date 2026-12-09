import { Navigate, createFileRoute, redirect } from "@tanstack/react-router";

import { schoolQuery, sessionQuery, useSession } from "@/web/features/session";
// From its own file: a barrel import here would put the whole onboarding feature in the entry chunk.
import { needsClass } from "@/web/features/onboarding/needs-class";
import { AppShell } from "@/web/features/shell";

/** Every signed-in page: requires a session and a finished first visit, then draws the shell. */
export const Route = createFileRoute("/_app")({
  beforeLoad: async ({ context }) => {
    const { viewer, actor } = await context.queryClient.ensureQueryData(sessionQuery);

    if (!viewer) {
      throw redirect({ to: "/connexion", replace: true });
    }

    // The team acting for someone skips the first visit: consent and setup are the person's own.
    if (actor === null && (!viewer.infoAcceptedAt || !viewer.onboardedAt || needsClass(viewer))) {
      throw redirect({ to: "/bienvenue", replace: true });
    }
  },
  loader: async ({ context }) => context.queryClient.ensureQueryData(schoolQuery),
  component: RouteComponent,
});

function RouteComponent() {
  const { viewer } = useSession();

  // The app opens on the session saved on the device; the fresh one may say it has ended since.
  if (!viewer) {
    return <Navigate replace to="/connexion" />;
  }

  return <AppShell />;
}
