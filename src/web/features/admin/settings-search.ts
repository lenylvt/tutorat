import { z } from "zod";

export const SETTINGS_TABS = ["regles", "journal", "annee"] as const;

export type SettingsTab = (typeof SETTINGS_TABS)[number];

/** The open tab of the settings, in the URL so a reload keeps it. */
export const settingsSearchSchema = z.object({ onglet: z.enum(SETTINGS_TABS).optional() });
