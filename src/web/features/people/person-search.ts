import { z } from "zod";

export const PERSON_TABS = ["profil", "tutorat", "activite", "suivi"] as const;

export type PersonTab = (typeof PERSON_TABS)[number];

/** The open tab of a person's file, in the URL so a link lands on it. */
export const personSearchSchema = z.object({ onglet: z.enum(PERSON_TABS).optional() });
