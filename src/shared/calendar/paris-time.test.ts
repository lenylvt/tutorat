import { describe, expect, it } from "vite-plus/test";

import { parisDate, parisInstant, parisTime } from "./paris-time";

describe("paris time", () => {
  it("converts winter and summer wall-clock times", () => {
    expect(parisInstant("2026-12-07", "08:05").toISOString()).toBe("2026-12-07T07:05:00.000Z");
    expect(parisInstant("2027-06-07", "08:05").toISOString()).toBe("2027-06-07T06:05:00.000Z");
  });

  it("reads the Paris day and time of an instant", () => {
    const lateEvening = new Date("2026-12-07T23:30:00Z");

    expect(parisDate(lateEvening)).toBe("2026-12-08");
    expect(parisTime(lateEvening)).toBe("00:30");
  });
});
