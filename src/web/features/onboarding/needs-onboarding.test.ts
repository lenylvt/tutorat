import { expect, it } from "vite-plus/test";

import { needsOnboarding } from "./needs-onboarding";
import { onboardingSteps } from "./onboarding-steps";

const firstVisit = {
  roles: ["student" as const],
  level: "2nde" as const,
  classId: "2A",
  infoAcceptedAt: null,
  onboardedAt: null,
};

const completed = { ...firstVisit, infoAcceptedAt: "2026-09-01", onboardedAt: "2026-09-01" };

it("requires a first visit even for a student whose class was already set by the team", () => {
  expect(needsOnboarding(firstVisit, null)).toBe(true);

  expect(needsOnboarding({ ...firstVisit, infoAcceptedAt: completed.infoAcceptedAt }, null)).toBe(
    true,
  );

  expect(needsOnboarding(completed, null)).toBe(false);
  expect(needsOnboarding({ ...completed, classId: null }, null)).toBe(true);
});

it("does not onboard the person while the team acts for them", () => {
  expect(needsOnboarding(firstVisit, { id: "admin", name: "Admin" })).toBe(false);
});

it("keeps the first visit for team accounts without forcing a school role", () => {
  for (const role of ["staff", "admin", "referent"] as const) {
    const member = { ...firstVisit, level: null, classId: null, roles: [role] };

    expect(needsOnboarding(member, null)).toBe(true);
    expect(onboardingSteps(member, "student")).toEqual(["info", "install"]);
    expect(needsOnboarding({ ...completed, roles: [role], classId: null }, null)).toBe(false);
  }
});

it("keeps the relevant steps for team members who also study or teach", () => {
  expect(onboardingSteps({ ...firstVisit, roles: ["referent", "student"] }, "student")).toContain(
    "school",
  );

  expect(onboardingSteps({ ...firstVisit, roles: ["staff", "teacher"] }, "teacher")).toContain(
    "chapters",
  );
});
