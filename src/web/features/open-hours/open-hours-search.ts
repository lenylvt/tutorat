import { z } from "zod";

/** The subject a student narrowed the list to, in the URL so a reload keeps it. */
export const openHoursSearchSchema = z.object({ matiere: z.string().min(1).optional() });
