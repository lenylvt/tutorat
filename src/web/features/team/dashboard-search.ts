import { z } from "zod";

export const DASHBOARD_TABS = ["a-traiter", "semaine", "tendances"] as const;

export type DashboardTab = (typeof DASHBOARD_TABS)[number];

/** The open tab of the dashboard, in the URL so a reload keeps it. */
export const dashboardSearchSchema = z.object({ onglet: z.enum(DASHBOARD_TABS).optional() });
