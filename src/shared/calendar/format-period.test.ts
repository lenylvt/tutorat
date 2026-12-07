import { describe, expect, it } from "vite-plus/test";

import { formatPeriod, formatPeriodStart } from "./format-period";

const periods = [
  { dayOfWeek: 1, number: 3, startsAt: "10:10", endsAt: "11:05" },
  { dayOfWeek: 3, number: 3, startsAt: "10:00", endsAt: "10:55" },
];

describe("formatPeriod", () => {
  it("gives the real times of the period on that day", () => {
    expect(formatPeriod(periods, 3, 3)).toBe("10 h 00 – 10 h 55");
  });

  it("takes the first day that has the period when no day is given", () => {
    expect(formatPeriod(periods, 3)).toBe("10 h 10 – 11 h 05");
    expect(formatPeriodStart(periods, 3)).toBe("10 h 10");
  });

  it("falls back to the number when the bell schedule has no such period", () => {
    expect(formatPeriod(periods, 9, 1)).toBe("créneau 9");
    expect(formatPeriodStart(periods, 9)).toBe("9");
  });
});
