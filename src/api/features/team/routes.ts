import { Hono } from "hono";

import type { AppEnv } from "../../lib/app-env";
import { teamArchiveRoutes } from "./archive-routes";
import { teamCatalogRoutes } from "./catalog-routes";
import { teamDashboardRoutes } from "./dashboard-routes";
import { teamListRoutes } from "./lists-routes";
import { teamPeopleRoutes } from "./people-routes";
import { teamSchoolDataRoutes } from "./school-data-routes";
import { teamSettingsRoutes } from "./settings-routes";
import { teamGroupRoutes } from "./booking/group-routes";
import { teamLessonRoutes } from "./booking/lesson-routes";
import { teamOpenHourRoutes } from "./booking/open-hour-routes";
import { teamRequestRoutes } from "./booking/request-routes";
import { newPersonRoutes } from "./accounts/new-person-routes";
import { teamConversationRoutes } from "./team-conversation-routes";

export const teamRoutes = new Hono<AppEnv>()
  .route("/dashboard", teamDashboardRoutes)
  .route("/people", teamPeopleRoutes)
  .route("/people", newPersonRoutes)
  .route("/lessons", teamLessonRoutes)
  .route("/requests", teamRequestRoutes)
  .route("/groups", teamGroupRoutes)
  .route("/open-hours", teamOpenHourRoutes)
  .route("/conversations", teamConversationRoutes)
  .route("/catalog", teamCatalogRoutes)
  .route("/school", teamSchoolDataRoutes)
  .route("/config", teamSettingsRoutes)
  .route("/lists", teamListRoutes)
  .route("/archive", teamArchiveRoutes);
