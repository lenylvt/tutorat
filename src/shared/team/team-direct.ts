import { z } from "zod";

/** Opens a chat between two people, as if one of them had started it. */
export const teamDirectSchema = z
  .object({ firstId: z.string().min(1), secondId: z.string().min(1) })
  .refine((pair) => pair.firstId !== pair.secondId, {
    message: "Choisissez deux personnes différentes.",
    path: ["secondId"],
  });
