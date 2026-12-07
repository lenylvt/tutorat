import { describe, expect, it } from "vite-plus/test";

import { isHoliday, weekOf } from "./school-week";

const calendar = {
  startsOn: "2026-09-01",
  endsOn: "2027-07-03",
  firstWeekAOn: "2026-08-31",
  holidays: [{ startsOn: "2026-10-17", endsOn: "2026-11-01" }],
};

describe("weekOf", () => {
  it("starts with week A and alternates", () => {
    expect(weekOf("2026-09-01", calendar)).toBe("A");
    expect(weekOf("2026-09-08", calendar)).toBe("B");
    expect(weekOf("2026-09-15", calendar)).toBe("A");
  });

  it("skips holiday weeks without breaking the alternation", () => {
    expect(weekOf("2026-10-16", calendar)).toBe("A");
    expect(weekOf("2026-10-20", calendar)).toBeNull();
    expect(weekOf("2026-11-02", calendar)).toBe("B");
  });

  it("is closed outside the school year", () => {
    expect(weekOf("2027-07-10", calendar)).toBeNull();
  });

  it("knows holidays", () => {
    expect(isHoliday("2026-10-25", calendar)).toBe(true);
    expect(isHoliday("2026-11-02", calendar)).toBe(false);
  });
});
