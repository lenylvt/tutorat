import { z } from "zod";

import { LEVELS, TRACKS } from "@/shared/db/column-values";

export const PEOPLE_TABS = ["students", "tutors", "teachers", "team", "todo", "all"] as const;

export type PeopleTab = (typeof PEOPLE_TABS)[number];

/** The people list's tab and filters, kept in the URL so a filtered view can be shared. */
export const peopleFiltersSchema = z.object({
  tab: z.enum(PEOPLE_TABS).optional(),
  q: z.string().optional(),
  level: z.enum(LEVELS).optional(),
  track: z.enum(TRACKS).optional(),
  classId: z.string().optional(),
  subjectId: z.string().optional(),
});

export type PeopleFilters = z.infer<typeof peopleFiltersSchema>;
