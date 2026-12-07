import { z } from "zod";

import { isoDateSchema } from "./calendar/iso-date";

export const slotSchema = z.object({
  date: isoDateSchema,
  periodNumber: z.number().int().min(1).max(20),
});

export const createRequestSchema = z.object({
  chapterId: z.string().min(1, "Choisissez un chapitre."),
  message: z.string().trim().max(1000),
  targetTutorId: z.string().min(1).nullable(),
  slots: z.array(slotSchema).min(1, "Choisissez au moins un créneau.").max(20),
});

export const addSlotsSchema = z.object({ slots: z.array(slotSchema).min(1).max(20) });

export const acceptRequestsSchema = z.object({
  requestIds: z.array(z.string().min(1)).min(1).max(12),
  slot: slotSchema,
  periodCount: z.union([z.literal(1), z.literal(2)]),
  roomId: z.string().min(1).nullable(),
  lessonId: z.string().min(1).nullable(),
});

export const cancelSchema = z.object({ note: z.string().trim().max(500) });
