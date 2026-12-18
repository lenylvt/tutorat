import type { Session } from "../session/session-query";
import { needsClass } from "./needs-class";

type FirstVisit = Pick<
  NonNullable<Session["viewer"]>,
  "infoAcceptedAt" | "onboardedAt" | "roles" | "level" | "classId"
>;

export function needsOnboarding(viewer: FirstVisit, actor: Session["actor"]) {
  // Only the person can complete their first visit, even for an account created by the team.
  return (
    actor === null &&
    (viewer.infoAcceptedAt === null || viewer.onboardedAt === null || needsClass(viewer))
  );
}
