import { z } from "zod";

export const GROUP_STEP_SLUGS = ["eleves", "sujet", "creneaux", "envoi"] as const;

export type GroupStepSlug = (typeof GROUP_STEP_SLUGS)[number];

/** The step of the group form, in the URL: the phone's back gesture goes one step back, not out. */
export const newGroupSearchSchema = z.object({ etape: z.enum(GROUP_STEP_SLUGS).optional() });
