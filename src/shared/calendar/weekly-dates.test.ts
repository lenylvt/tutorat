import { describe, expect, it } from "vite-plus/test";

import { weekOf } from "./school-week";
import { weeklyDates } from "./weekly-dates";

const calendar = {
  startsOn: "2026-09-01",
  endsOn: "2027-07-03",
  firstWeekAOn: "2026-08-31",
  holidays: [{ startsOn: "2026-10-17", endsOn: "2026-11-01" }],
};

const isOpen = (date: string) => weekOf(date, calendar) !== null;

describe("weeklyDates", () => {
  it("repeats the weekday each week", () => {
    expect(weeklyDates("2026-09-01", 3, isOpen)).toEqual([
      "2026-09-01",
      "2026-09-08",
      "2026-09-15",
    ]);
  });

  it("skips holiday weeks instead of moving the rest", () => {
    expect(weeklyDates("2026-10-13", 4, isOpen)).toEqual(["2026-10-13", "2026-11-03"]);
  });

  it("gives one date when not repeated", () => {
    expect(weeklyDates("2026-09-01", 1, isOpen)).toEqual(["2026-09-01"]);
  });
});
