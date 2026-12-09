import { describe, expect, it } from "vite-plus/test";

import { lessonWhen } from "./lesson-when";

const lesson = { startsAt: null, endsAt: null };

describe("lessonWhen", () => {
  it("names today, tomorrow and yesterday", () => {
    expect(lessonWhen({ ...lesson, date: "2026-12-08" }, "2026-12-08")).toBe("Aujourd’hui");
    expect(lessonWhen({ ...lesson, date: "2026-12-09" }, "2026-12-08")).toBe("Demain");
    expect(lessonWhen({ ...lesson, date: "2026-12-07" }, "2026-12-08")).toBe("Hier");
  });

  it("dates the other days", () => {
    expect(lessonWhen({ ...lesson, date: "2026-12-10" }, "2026-12-08")).not.toMatch(
      /Aujourd|Demain|Hier/u,
    );
  });
});
