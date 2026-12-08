import { z } from "zod";

import { LEVELS, TRACKS } from "./db/column-values";
import { NOTIFICATION_EVENTS } from "./notification-events";

const nameSchema = z.string().trim().min(2, "Au moins 2 caractères.").max(80);

export const schoolProfileSchema = z.object({
  level: z.enum(LEVELS),
  track: z.enum(TRACKS).nullable(),
  classId: z.string().min(1, "Choisissez votre classe."),
  name: nameSchema,
  wantsToTutor: z.boolean(),
});

// A teacher has no level or class; the team validates the profile before it counts.
export const teacherProfileSchema = z.object({ name: nameSchema });

export const profileSchema = z.object({
  name: nameSchema,
  // Empty for people without a class (the team, teachers): the class stays as it is.
  classId: z.string(),
  maxStudents: z.number().int().min(1).max(12),
});

export const notificationPreferencesSchema = z.array(
  z.object({
    event: z.enum(NOTIFICATION_EVENTS),
    isPushEnabled: z.boolean(),
    isEmailEnabled: z.boolean(),
  }),
);

export const pushSubscriptionSchema = z.object({
  endpoint: z.url(),
  keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
});
