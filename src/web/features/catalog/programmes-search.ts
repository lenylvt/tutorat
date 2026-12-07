import { z } from "zod";

/** The programme on screen lives in the URL, so a reload or a shared link keeps it. */
export const programmesSearchSchema = z.object({
  subject: z.string().optional(),
  level: z.enum(["2nde", "1re", "tle"]).optional(),
});

export type ProgrammesSearch = z.infer<typeof programmesSearchSchema>;
