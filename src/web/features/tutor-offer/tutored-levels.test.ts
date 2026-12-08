import { describe, expect, it } from "vite-plus/test";

import { DEFAULT_FEATURES } from "@/shared/settings";

import { tutoredLevels } from "./tutored-levels";

const values = (levels: ReturnType<typeof tutoredLevels>) => levels.map((level) => level.value);

describe("tutoredLevels", () => {
  it("offers secondes and premières while terminales cannot ask", () => {
    expect(values(tutoredLevels("tle", DEFAULT_FEATURES))).toEqual(["2nde", "1re"]);
  });

  it("adds terminales once they can ask for help", () => {
    expect(values(tutoredLevels("tle", { ...DEFAULT_FEATURES, finalYearStudents: true }))).toEqual([
      "2nde",
      "1re",
      "tle",
    ]);

    expect(
      values(tutoredLevels("alumni", { ...DEFAULT_FEATURES, finalYearStudents: true })),
    ).toEqual(["2nde", "1re", "tle"]);
  });

  it("never offers a level above the tutor's own class", () => {
    expect(values(tutoredLevels("1re", { ...DEFAULT_FEATURES, finalYearStudents: true }))).toEqual([
      "2nde",
      "1re",
    ]);
  });
});
