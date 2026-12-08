import { z } from "zod";

import { isoDateSchema } from "./calendar/iso-date";
import { WEEK_RULES } from "./db/column-values";

export const roomSchema = z.object({
  name: z.string().trim().min(1, "Donnez un nom à la salle.").max(60),
  capacity: z.number().int().min(1).max(500),
  directions: z.string().trim().max(120, "120 caractères au plus pour l’accès."),
  isOpenToAll: z.boolean(),
  isDefault: z.boolean(),
  active: z.boolean(),
});

export const roomOpeningsSchema = z.object({
  openings: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(1).max(6),
        periodNumber: z.number().int().min(1).max(20),
        week: z.enum(WEEK_RULES),
      }),
    )
    .max(300),
});

export const roomAccessSchema = z.object({ tutorIds: z.array(z.string().min(1)).max(500) });

export const planningQuerySchema = z.object({ date: isoDateSchema });
