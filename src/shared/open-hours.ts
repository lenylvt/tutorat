import { z } from "zod";

import { isoDateSchema } from "./calendar/iso-date";
import { TRACKS } from "./db/column-values";

export const OPEN_HOUR_LEVELS = ["2nde", "1re", "tle"] as const;

/** Each list narrows who sees the Open Hour; an empty list lets everyone in. */
export const openHourAudienceSchema = z.object({
  levels: z.array(z.enum(OPEN_HOUR_LEVELS)).max(OPEN_HOUR_LEVELS.length),
  tracks: z.array(z.enum(TRACKS)).max(TRACKS.length),
  classIds: z.array(z.string().min(1)).max(80),
  chapterIds: z.array(z.string().min(1)).max(60),
});

export type OpenHourAudience = z.infer<typeof openHourAudienceSchema>;

export const openHourSchema = z.object({
  subjectId: z.string().min(1, "Choisissez une matière."),
  audience: openHourAudienceSchema,
  date: isoDateSchema,
  periodNumber: z.number().int().min(1, "Choisissez une heure.").max(20),
  periodCount: z.number().int().min(1).max(4),
  roomId: z.string().min(1).nullable(),
  capacity: z.number().int().min(1, "Au moins une place.").max(60),
  description: z.string().trim().max(300),
  // The same Open Hour this many weeks in a row, holidays skipped.
  weeks: z.number().int().min(1).max(12),
});

export const openHourRoomsQuerySchema = z.object({
  date: isoDateSchema,
  periodNumber: z.coerce.number().int().min(1).max(20),
  periodCount: z.coerce.number().int().min(1).max(4),
});
