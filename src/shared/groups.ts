import { z } from "zod";

import { WEEK_RULES } from "./db/column-values";

export const groupScheduleSchema = z.object({
  dayOfWeek: z.number().int().min(1).max(6),
  periodNumber: z.number().int().min(1).max(20),
  week: z.enum(WEEK_RULES),
  roomId: z.string().min(1).nullable(),
});

export const groupSchema = z.object({
  name: z.string().trim().min(1, "Donnez un nom au groupe.").max(60),
  subjectId: z.string().min(1, "Choisissez une matière."),
  chapterIds: z.array(z.string().min(1)).max(100),
  schedules: z.array(groupScheduleSchema).min(1, "Ajoutez au moins un créneau.").max(10),
  studentIds: z.array(z.string().min(1)).max(40),
});

export const groupResponseSchema = z.object({ isAccepted: z.boolean() });

export const groupFilesSchema = z.object({ fileIds: z.array(z.string().min(1)).min(1).max(30) });

/** The group whose tutor's busy periods are asked; none for a group being created. */
export const groupBusyQuerySchema = z.object({ groupId: z.string().min(1).optional() });
