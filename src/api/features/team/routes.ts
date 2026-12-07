import { Hono } from "hono";

import type { AppEnv } from "../../lib/app-env";
import { teamArchiveRoutes } from "./archive-routes";
import { teamBroadcastRoutes } from "./broadcast-routes";
import { teamCatalogRoutes } from "./catalog-routes";
import { teamDashboardRoutes } from "./dashboard-routes";
import { teamListRoutes } from "./lists-routes";
import { teamPeopleRoutes } from "./people-routes";
import { teamSchoolDataRoutes } from "./school-data-routes";
import { teamSettingsRoutes } from "./settings-routes";

export const teamRoutes = new Hono<AppEnv>()
  .route("/dashboard", teamDashboardRoutes)
  .route("/people", teamPeopleRoutes)
  .route("/catalog", teamCatalogRoutes)
  .route("/school", teamSchoolDataRoutes)
  .route("/config", teamSettingsRoutes)
  .route("/lists", teamListRoutes)
  .route("/broadcast", teamBroadcastRoutes)
  .route("/archive", teamArchiveRoutes);
