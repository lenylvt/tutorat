import { z } from "zod";

export const ONBOARDING_STEP_SLUGS = [
  "bienvenue",
  "profil",
  "classe",
  "chapitres",
  "dispos",
  "seances",
  "engagement",
  "installer",
] as const;

export type OnboardingStepSlug = (typeof ONBOARDING_STEP_SLUGS)[number];

/** The first visit's step, in the URL: the phone's back gesture goes one step back, not out. */
export const onboardingSearchSchema = z.object({ etape: z.enum(ONBOARDING_STEP_SLUGS).optional() });
