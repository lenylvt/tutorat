import { z } from "zod";

export const OPEN_HOUR_STEP_SLUGS = ["eleves", "sujet", "quand", "salle", "envoi"] as const;

export type OpenHourStepSlug = (typeof OPEN_HOUR_STEP_SLUGS)[number];

/** The step of the form, in the URL: the phone's back gesture goes one step back, not out. */
export const newOpenHourSearchSchema = z.object({ etape: z.enum(OPEN_HOUR_STEP_SLUGS).optional() });
