import { describe, expect, it } from "vite-plus/test";

import { DEFAULT_FEATURES } from "../../../shared/settings";
import { rolesForLevel } from "./roles-for-level";

describe("rolesForLevel", () => {
  it("makes secondes students only", () => {
    expect(rolesForLevel("2nde", DEFAULT_FEATURES, true)).toEqual({
      isStudent: true,
      isTutor: false,
    });
  });

  it("makes terminales tutors when they want to", () => {
    expect(rolesForLevel("tle", DEFAULT_FEATURES, true)).toEqual({
      isStudent: false,
      isTutor: true,
    });

    expect(rolesForLevel("tle", DEFAULT_FEATURES, false)).toEqual({
      isStudent: false,
      isTutor: false,
    });
  });

  it("lets premières tutor only once the staff switches it on", () => {
    expect(rolesForLevel("1re", DEFAULT_FEATURES, true).isTutor).toBe(false);

    expect(rolesForLevel("1re", { ...DEFAULT_FEATURES, firstYearTutors: true }, true).isTutor).toBe(
      true,
    );
  });

  it("lets terminales ask for help once the staff switches it on", () => {
    expect(
      rolesForLevel("tle", { ...DEFAULT_FEATURES, finalYearStudents: true }, false).isStudent,
    ).toBe(true);
  });
});
