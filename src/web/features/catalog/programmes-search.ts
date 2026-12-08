import { z } from "zod";

export const PROGRAMMES_TABS = ["2nde", "1re", "tle", "matieres"] as const;

export type ProgrammesTab = (typeof PROGRAMMES_TABS)[number];

export type ProgrammeLevel = Exclude<ProgrammesTab, "matieres">;

/** The open tab, subject and search, in the URL so a reload or a shared link keeps them. */
export const programmesSearchSchema = z.object({
  onglet: z.enum(PROGRAMMES_TABS).optional(),
  matiere: z.string().optional(),
  q: z.string().optional(),
});

export type ProgrammesSearch = z.infer<typeof programmesSearchSchema>;
