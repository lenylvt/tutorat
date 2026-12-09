import { z } from "zod";

import { LEVELS, ROLES, TRACKS } from "../db/column-values";

/** An account the team creates by hand: the person then signs in with this address. */
export const newPersonSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Adresse e-mail invalide.")),
  name: z.string().trim().min(2, "Au moins 2 caractères.").max(80),
  roles: z.array(z.enum(ROLES)).min(1, "Choisissez au moins un rôle."),
  level: z.enum(LEVELS).nullable(),
  track: z.enum(TRACKS).nullable(),
  classId: z.string().min(1).nullable(),
});
