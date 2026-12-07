import { describe, expect, it } from "vite-plus/test";

import { addDays, dayOfWeek, daysBetween, mondayOf } from "./iso-date";

describe("iso dates", () => {
  it("adds days across months and the October clock change", () => {
    expect(addDays("2026-10-24", 2)).toBe("2026-10-26");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("numbers days from Monday", () => {
    expect(dayOfWeek("2026-12-07")).toBe(1);
    expect(dayOfWeek("2026-12-13")).toBe(7);
  });

  it("finds the Monday of a week", () => {
    expect(mondayOf("2026-12-10")).toBe("2026-12-07");
    expect(mondayOf("2026-12-07")).toBe("2026-12-07");
  });

  it("counts days between two dates", () => {
    expect(daysBetween("2026-12-07", "2026-12-21")).toBe(14);
  });
});
