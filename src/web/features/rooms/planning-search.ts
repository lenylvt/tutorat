import { z } from "zod";

import { isoDateSchema } from "@/shared/calendar/iso-date";

export const PLANNING_TABS = ["occupees", "toutes"] as const;

export type PlanningTab = (typeof PLANNING_TABS)[number];

/** The day and the rooms shown, in the URL so a reload or a shared link keeps them. */
export const planningSearchSchema = z.object({
  date: isoDateSchema.optional(),
  onglet: z.enum(PLANNING_TABS).optional(),
});

export type PlanningSearch = z.infer<typeof planningSearchSchema>;
