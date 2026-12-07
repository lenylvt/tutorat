import { z } from "zod";

export const ROOMS_TABS = ["ouvertes", "fermees"] as const;

export type RoomsTab = (typeof ROOMS_TABS)[number];

/** The open tab and filters, in the URL so a reload or a shared link keeps them. */
export const roomsSearchSchema = z.object({
  onglet: z.enum(ROOMS_TABS).optional(),
  q: z.string().optional(),
  acces: z.enum(["tous", "choisis"]).optional(),
  creneaux: z.enum(["avec", "sans"]).optional(),
});

export type RoomsSearch = z.infer<typeof roomsSearchSchema>;
