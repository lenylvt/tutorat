import { z } from "zod";

export const MAX_FILE_BYTES = 500 * 1024 * 1024;

export const FILE_TOO_LARGE_MESSAGE = "500 Mo maximum par fichier.";

export const newFileSchema = z.object({
  name: z.string().trim().min(1).max(200),
  contentType: z.string().min(1).max(200),
  size: z.number().int().min(1).max(MAX_FILE_BYTES, FILE_TOO_LARGE_MESSAGE),
  subjectId: z.string().min(1).nullable(),
});

/** What the owner (or the team acting for them) changes on a stored file. */
export const fileEditSchema = newFileSchema.pick({ name: true, subjectId: true });
