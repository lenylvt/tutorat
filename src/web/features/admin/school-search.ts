import { z } from "zod";

import { programmesSearchSchema } from "@/web/features/catalog";

export const SCHOOL_TABS = ["programmes", "classes", "calendrier", "salles"] as const;

/** The open tab and the programme on screen, in the URL so a reload or a shared link keeps them. */
export const schoolSearchSchema = programmesSearchSchema.extend({
  onglet: z.enum(SCHOOL_TABS).optional(),
});

export type SchoolSearch = z.infer<typeof schoolSearchSchema>;
