import { describe, expect, it } from "vite-plus/test";

import { canChangeRole, canTutor, isTeam } from "./roles";

describe("canChangeRole", () => {
  it("lets any team member set élève, tuteur and prof", () => {
    expect(canChangeRole(["referent"], "tutor")).toBe(true);
    expect(canChangeRole(["referent"], "teacher")).toBe(true);
    expect(canChangeRole(["staff"], "student")).toBe(true);
  });

  it("keeps team roles for the admin", () => {
    expect(canChangeRole(["referent"], "staff")).toBe(false);
    expect(canChangeRole(["staff"], "admin")).toBe(false);
    expect(canChangeRole(["staff"], "referent")).toBe(false);
    expect(canChangeRole(["admin"], "staff")).toBe(true);
  });
});

describe("isTeam", () => {
  it("counts référents in the team", () => {
    expect(isTeam(["referent"])).toBe(true);
    expect(isTeam(["tutor", "student"])).toBe(false);
  });
});

describe("canTutor", () => {
  it("gives teachers what tutors have", () => {
    expect(canTutor(["teacher"])).toBe(true);
    expect(canTutor(["tutor", "student"])).toBe(true);
    expect(canTutor(["student", "staff"])).toBe(false);
  });
});
