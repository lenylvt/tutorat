import { z } from "zod";

import { isoDateSchema } from "./calendar/iso-date";
import { WEEKS } from "./db/column-values";

export const tutorChaptersSchema = z.object({ chapterIds: z.array(z.string().min(1)).max(500) });

export const availabilitySlotSchema = z.object({
  dayOfWeek: z.number().int().min(1).max(6),
  periodNumber: z.number().int().min(1).max(20),
  week: z.enum(WEEKS),
});

export const availabilitiesSchema = z.object({ slots: z.array(availabilitySlotSchema).max(240) });

export const availabilityExceptionSchema = z.object({
  date: isoDateSchema,
  periodNumber: z.number().int().min(1).max(20).nullable(),
  isAvailable: z.boolean(),
});
