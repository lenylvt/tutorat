import { z } from "zod";

import { LEVELS, ROLES } from "@/shared/db/schema";

/** The people table's filters, kept in the URL so a filtered view can be shared. */
export const peopleFiltersSchema = z.object({
  q: z.string().optional(),
  role: z.enum(ROLES).optional(),
  level: z.enum(LEVELS).optional(),
  classId: z.string().optional(),
  subjectId: z.string().optional(),
  status: z.enum(["suspended", "pending"]).optional(),
});

export type PeopleFilters = z.infer<typeof peopleFiltersSchema>;
