import { describe, expect, it } from "vite-plus/test";

import { formatMinutes } from "./format-minutes";

describe("formatMinutes", () => {
  it("says minutes alone under an hour", () => {
    expect(formatMinutes(45)).toBe("45 min");
  });

  it("drops the minutes of whole hours and pads the others", () => {
    expect(formatMinutes(180)).toBe("3 h");
    expect(formatMinutes(725)).toBe("12 h 05");
  });

  it("groups thousands of hours the French way", () => {
    expect(formatMinutes(1200 * 60)).toBe("1 200 h");
  });
});
