import { z } from "zod";

/** How the library is arranged, in the URL so a reload or the back button keeps it. */
export const filesSearchSchema = z.object({
  ranger: z.enum(["matiere", "seance"]).optional(),
});

export type FilesSearch = z.infer<typeof filesSearchSchema>;
