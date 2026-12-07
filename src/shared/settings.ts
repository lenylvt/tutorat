import { z } from "zod";

export const settingsSchema = z.object({
  minRequestDelayHours: z.number().int().min(0).max(336),
  exclusivityHours: z.number().int().min(0).max(168),
  unansweredAlertHours: z.number().int().min(1).max(336),
  isTutorValidationManual: z.boolean(),
  isInstallRequiredForTutors: z.boolean(),
  defaultRoomAlertThreshold: z.number().int().min(1).max(1000),
  isAccessRestricted: z.boolean(),
});

export type Settings = z.infer<typeof settingsSchema>;

export const DEFAULT_SETTINGS = {
  minRequestDelayHours: 48,
  exclusivityHours: 24,
  unansweredAlertHours: 24,
  isTutorValidationManual: false,
  isInstallRequiredForTutors: false,
  defaultRoomAlertThreshold: 30,
  isAccessRestricted: false,
} satisfies Settings;

export const featuresSchema = z.object({
  firstYearTutors: z.boolean(),
  finalYearStudents: z.boolean(),
  directChats: z.boolean(),
  supportChat: z.boolean(),
  reports: z.boolean(),
  rooms: z.boolean(),
  groups: z.boolean(),
});

export type Features = z.infer<typeof featuresSchema>;

export const DEFAULT_FEATURES = {
  firstYearTutors: false,
  finalYearStudents: false,
  directChats: true,
  supportChat: true,
  reports: true,
  rooms: true,
  groups: true,
} satisfies Features;
