import { z } from "zod";

import { isoDateSchema } from "../calendar/iso-date";

const timeSchema = z.string().regex(/^\d{2}:\d{2}$/u, "Format HH:MM.");

export const schoolYearSchema = z
  .object({
    label: z.string().trim().min(1).max(20),
    startsOn: isoDateSchema,
    endsOn: isoDateSchema,
    firstWeekAOn: isoDateSchema,
  })
  .refine((year) => year.startsOn < year.endsOn, {
    message: "La fin suit le début.",
    path: ["endsOn"],
  });

export const holidaySchema = z
  .object({
    label: z.string().trim().min(1).max(60),
    startsOn: isoDateSchema,
    endsOn: isoDateSchema,
  })
  .refine((holiday) => holiday.startsOn <= holiday.endsOn, {
    message: "La fin suit le début.",
    path: ["endsOn"],
  });

export const periodsSchema = z.object({
  periods: z
    .array(
      z
        .object({
          dayOfWeek: z.number().int().min(1).max(6),
          number: z.number().int().min(1).max(20),
          startsAt: timeSchema,
          endsAt: timeSchema,
        })
        .refine((period) => period.startsAt < period.endsAt, { message: "La fin suit le début." }),
    )
    .max(120),
});
