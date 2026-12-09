import { describe, expect, it } from "vite-plus/test";

import { startPeriods } from "./start-periods";

const PERIODS = [
  { number: 1, startsAt: "08:00", endsAt: "08:55" },
  { number: 2, startsAt: "09:00", endsAt: "09:55" },
  { number: 3, startsAt: "10:10", endsAt: "11:05" },
];

const numbersOf = (starts: ReturnType<typeof startPeriods>) => starts.map((start) => start.number);

describe("startPeriods", () => {
  it("offers every period for one hour", () => {
    expect(
      numbersOf(startPeriods({ periods: PERIODS, count: 1, lessons: [], nowTime: null })),
    ).toEqual([1, 2, 3]);
  });

  it("leaves out starts whose later periods do not exist and spans the whole block", () => {
    const starts = startPeriods({ periods: PERIODS, count: 2, lessons: [], nowTime: null });

    expect(starts.map((start) => [start.number, start.startsAt, start.endsAt])).toEqual([
      [1, "08:00", "09:55"],
      [2, "09:00", "11:05"],
    ]);
  });

  it("leaves out starts that overlap a lesson", () => {
    const starts = startPeriods({
      periods: PERIODS,
      count: 2,
      lessons: [{ periodNumber: 3, periodCount: 1 }],
      nowTime: null,
    });

    expect(numbersOf(starts)).toEqual([1]);
  });

  it("leaves out periods already started today", () => {
    expect(
      numbersOf(startPeriods({ periods: PERIODS, count: 1, lessons: [], nowTime: "09:00" })),
    ).toEqual([3]);
  });
});
