import { z } from "zod";

import { slotSchema } from "../requests";

const idSchema = z.string().min(1);

/** What the team changes on an open request; slots, when given, replace the old ones. */
export const requestEditSchema = z
  .object({
    chapterId: idSchema,
    message: z.string().trim().max(1000),
    targetTutorId: idSchema.nullable(),
    slots: z.array(slotSchema).min(1, "Gardez au moins un créneau.").max(20),
  })
  .partial();

/** Hands a request to a tutor, as if they had accepted it (a question: as if they had answered). */
export const requestAssignSchema = z.object({
  tutorId: z.string().min(1, "Choisissez un tuteur."),
  slot: slotSchema.nullable(),
  periodCount: z.union([z.literal(1), z.literal(2)]),
  roomId: idSchema.nullable(),
});
