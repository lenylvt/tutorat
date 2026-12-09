import { z } from "zod";

import { monlyceeAddressSchema } from "../auth";
import { LEVELS, TRACKS } from "../db/column-values";

export const subjectSchema = z.object({
  name: z.string().trim().min(1, "Donnez un nom.").max(80),
  track: z.enum(TRACKS).nullable(),
  isOrientation: z.boolean(),
  active: z.boolean(),
});

export const chapterSchema = z.object({
  subjectId: z.string().min(1),
  level: z.enum(LEVELS),
  track: z.enum(TRACKS).nullable(),
  title: z.string().trim().min(1, "Donnez un titre.").max(160),
  active: z.boolean(),
});

/** The new order of a list after a drag and drop: every id, in order. */
export const reorderSchema = z.object({ ids: z.array(z.string().min(1)).min(1).max(500) });

export const classSchema = z.object({
  name: z.string().trim().min(1).max(60),
  code: z.string().trim().min(1).max(12),
  level: z.enum(LEVELS),
  track: z.enum(TRACKS).nullable(),
  active: z.boolean(),
});

export const allowlistSchema = z.object({
  emails: z.array(monlyceeAddressSchema).max(5000),
});

export const chapterTutorSchema = z.object({ tutorId: z.string().min(1) });
