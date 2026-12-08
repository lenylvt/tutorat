import { z } from "zod";

export const LESSONS_TABS = ["a-venir", "passees"] as const;

export type LessonsTab = (typeof LESSONS_TABS)[number];

/** The open tab of "Mes séances", in the URL so coming back from a lesson keeps it. */
export const lessonsSearchSchema = z.object({ onglet: z.enum(LESSONS_TABS).optional() });
