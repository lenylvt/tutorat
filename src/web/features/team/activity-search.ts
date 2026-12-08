import { z } from "zod";

import { isoDateSchema } from "@/shared/calendar/iso-date";

export const ACTIVITY_TABS = ["seances", "demandes", "groupes"] as const;

/** The open tab and its filters, in the URL so a reload or a shared link keeps them. */
export const activitySearchSchema = z.object({
  onglet: z.enum(ACTIVITY_TABS).optional(),
  semaine: isoDateSchema.optional(),
  statut: z.enum(["open", "accepted", "cancelled"]).optional(),
  // The lessons tab's own filters; "statut" already belongs to the requests tab.
  etat: z.enum(["scheduled", "cancelled"]).optional(),
  q: z.string().max(100).optional(),
});

export type ActivitySearch = z.infer<typeof activitySearchSchema>;
