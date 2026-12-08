import { z } from "zod";

export const STEP_SLUGS = ["type", "chapitre", "creneaux", "envoi", "question"] as const;

export type StepSlug = (typeof STEP_SLUGS)[number];

/** The request form's step, in the URL: the phone's back gesture goes one step back, not out. */
export const askHelpSearchSchema = z.object({ etape: z.enum(STEP_SLUGS).optional() });
