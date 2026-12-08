import { describe, expect, it } from "vite-plus/test";

import { lessonWeeks } from "./lesson-weeks";

// Tuesday 8 December 2026.
const today = "2026-12-08";

describe("lessonWeeks", () => {
  it("cuts lessons into weeks, keeping their order", () => {
    const weeks = lessonWeeks(
      [{ date: "2026-12-08" }, { date: "2026-12-11" }, { date: "2026-12-14" }],
      today,
    );

    expect(weeks.map((week) => week.lessons.length)).toEqual([2, 1]);
    expect(weeks.map((week) => week.monday)).toEqual(["2026-12-07", "2026-12-14"]);
  });

  it("names this week, the next and the last, and dates the others", () => {
    const titles = lessonWeeks(
      [
        { date: "2026-12-01" },
        { date: "2026-12-09" },
        { date: "2026-12-16" },
        { date: "2027-01-05" },
      ],
      today,
    ).map((week) => week.title);

    expect(titles).toEqual([
      "Semaine dernière",
      "Cette semaine",
      "Semaine prochaine",
      "Semaine du 4 janvier",
    ]);
  });
});
