import { z } from "zod";

export const lessonScopeSchema = z.object({ scope: z.enum(["upcoming", "past"]) });

export const lessonContentSchema = z
  .object({
    body: z.string().trim().max(5000),
    fileIds: z.array(z.string().min(1)).max(30),
  })
  .refine((content) => content.body !== "" || content.fileIds.length > 0, {
    message: "Écrivez une note ou ajoutez un fichier.",
    path: ["body"],
  });

/** A published lesson note, corrected by its author or the team. */
export const lessonContentEditSchema = z.object({
  body: z.string().trim().min(1, "Écrivez la note, ou supprimez-la.").max(5000),
});
