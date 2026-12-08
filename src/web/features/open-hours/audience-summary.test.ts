import { describe, expect, it } from "vite-plus/test";

import { audienceSummary } from "./audience-summary";

const SCHOOL = {
  classes: [{ id: "c1", name: "2nde A" }],
  chapters: [{ id: "ch1", title: "Fonctions" }],
};

describe("audienceSummary", () => {
  it("says everyone when nothing narrows it", () => {
    expect(audienceSummary({ levels: [], tracks: [], classIds: [], chapterIds: [] }, SCHOOL)).toBe(
      "Tous les élèves",
    );
  });

  it("names each filter the teacher set", () => {
    expect(
      audienceSummary(
        { levels: ["2nde", "1re"], tracks: ["stmg"], classIds: ["c1"], chapterIds: ["ch1"] },
        SCHOOL,
      ),
    ).toBe("Seconde, Première · Technologique · 2nde A · Fonctions");
  });
});
