import { describe, expect, it } from "vite-plus/test";

import { needsClass } from "./needs-class";

describe("needsClass", () => {
  it("asks a student without a class", () => {
    expect(needsClass({ classId: null, level: null, roles: ["student"] })).toBe(true);
  });

  it("leaves a student with a class alone", () => {
    expect(needsClass({ classId: "c1", level: "2nde", roles: ["student", "tutor"] })).toBe(false);
  });

  it("never asks a teacher, even one with every role", () => {
    expect(
      needsClass({ classId: null, level: null, roles: ["admin", "student", "teacher", "tutor"] }),
    ).toBe(false);
  });

  it("never asks a former student", () => {
    expect(needsClass({ classId: null, level: "alumni", roles: ["tutor"] })).toBe(false);
  });
});
