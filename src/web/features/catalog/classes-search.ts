import { z } from "zod";

export const CLASSES_TABS = ["2nde", "1re", "tle", "acces"] as const;

export type ClassesTab = (typeof CLASSES_TABS)[number];

/** The open tab and the search, in the URL so a reload or a shared link keeps them. */
export const classesSearchSchema = z.object({
  onglet: z.enum(CLASSES_TABS).optional(),
  q: z.string().optional(),
});

export type ClassesSearch = z.infer<typeof classesSearchSchema>;
