import { z } from "zod";

export const CALENDAR_TABS = ["annees", "vacances", "horaires"] as const;

export type CalendarTab = (typeof CALENDAR_TABS)[number];

/** The open tab of the calendar, in the URL so a reload keeps it. */
export const calendarSearchSchema = z.object({ onglet: z.enum(CALENDAR_TABS).optional() });
