import { describe, expect, it } from "vite-plus/test";

import { scheduleClash } from "./schedule-clash";

// 2026-12-14 is a Monday of week A, 2026-12-21 a Monday of week B.
const weekOf = (date: string) => (date === "2026-12-14" ? "A" : date === "2026-12-21" ? "B" : null);

const MONDAY_A = { date: "2026-12-14", periodNumber: 3, periodCount: 2 };

describe("scheduleClash", () => {
  it("finds a lesson on the same weekday and period", () => {
    expect(scheduleClash({ dayOfWeek: 1, periodNumber: 4, week: "both" }, [MONDAY_A], weekOf)).toBe(
      MONDAY_A,
    );
  });

  it("ignores a lesson in a week the schedule skips", () => {
    expect(
      scheduleClash({ dayOfWeek: 1, periodNumber: 3, week: "B" }, [MONDAY_A], weekOf),
    ).toBeUndefined();
  });

  it("ignores other periods and other days", () => {
    expect(
      scheduleClash({ dayOfWeek: 1, periodNumber: 5, week: "A" }, [MONDAY_A], weekOf),
    ).toBeUndefined();

    expect(
      scheduleClash({ dayOfWeek: 2, periodNumber: 3, week: "A" }, [MONDAY_A], weekOf),
    ).toBeUndefined();
  });

  it("ignores days the lycée is closed", () => {
    const holiday = { date: "2026-12-28", periodNumber: 3, periodCount: 1 };

    expect(
      scheduleClash({ dayOfWeek: 1, periodNumber: 3, week: "both" }, [holiday], weekOf),
    ).toBeUndefined();
  });
});
