import { createFileRoute, redirect } from "@tanstack/react-router";

import { OnboardingPage } from "@/web/features/onboarding";
import { schoolQuery, sessionQuery } from "@/web/features/session";

export const Route = createFileRoute("/bienvenue")({
  beforeLoad: async ({ context }) => {
    const { viewer } = await context.queryClient.ensureQueryData(sessionQuery);

    if (!viewer) {
      throw redirect({ to: "/connexion", replace: true });
    }
  },
  loader: async ({ context }) => context.queryClient.ensureQueryData(schoolQuery),
  component: OnboardingPage,
});
