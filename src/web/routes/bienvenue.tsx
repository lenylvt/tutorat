import { needsOnboarding } from "@/web/features/onboarding/needs-onboarding";
import { createFileRoute, redirect } from "@tanstack/react-router";

import { OnboardingPage } from "@/web/features/onboarding";
import { onboardingSearchSchema } from "@/web/features/onboarding/onboarding-search";
import { schoolQuery, sessionQuery } from "@/web/features/session";

export const Route = createFileRoute("/bienvenue")({
  validateSearch: onboardingSearchSchema,
  beforeLoad: async ({ context }) => {
    const { viewer, actor } = await context.queryClient.fetchQuery(sessionQuery);

    if (!viewer) {
      throw redirect({ to: "/connexion", replace: true });
    }

    if (!needsOnboarding(viewer, actor)) {
      throw redirect({ to: "/accueil", replace: true });
    }
  },
  loader: async ({ context }) => context.queryClient.ensureQueryData(schoolQuery),
  component: RouteComponent,
});

function RouteComponent() {
  const { etape } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <OnboardingPage
      onStepChange={(next) => void navigate({ search: { etape: next } })}
      step={etape}
    />
  );
}
