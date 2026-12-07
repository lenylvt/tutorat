import { z } from "zod";

export const reportSchema = z.object({
  lessonId: z.string().min(1).nullable(),
  body: z.string().trim().min(3, "Décrivez le problème en quelques mots.").max(2000),
});
