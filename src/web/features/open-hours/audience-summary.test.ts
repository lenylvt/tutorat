import { describe, expect, it } from "vite-plus/test";

import { audienceSummary } from "./audience-summary";

const SCHOOL = {
  classes: [
    { id: "c1", name: "2nde 2", level: "2nde" as const },
    { id: "c2", name: "Première 2", level: "1re" as const },
  ],
  chapters: [{ id: "ch1", title: "Fonctions" }],
};

const NOBODY_CHOSEN = { levels: [], tracks: [], classIds: [], chapterIds: [] };

describe("audienceSummary", () => {
  it("says everyone when nothing narrows it", () => {
    expect(audienceSummary(NOBODY_CHOSEN, SCHOOL)).toBe("Tous les élèves");
  });

  it("makes clear that a selected class restricts its whole level", () => {
    expect(audienceSummary({ ...NOBODY_CHOSEN, levels: ["1re"], classIds: ["c2"] }, SCHOOL)).toBe(
      "Première 2 uniquement",
    );
  });

  it("names a class in place of its level, and keeps the other levels whole", () => {
    expect(
      audienceSummary({ ...NOBODY_CHOSEN, levels: ["2nde", "1re"], classIds: ["c1"] }, SCHOOL),
    ).toBe("2nde 2, Première");
  });

  it("names only the classes when no level is ticked", () => {
    expect(audienceSummary({ ...NOBODY_CHOSEN, classIds: ["c1", "c2"] }, SCHOOL)).toBe(
      "2nde 2, Première 2",
    );
  });

  it("puts the voie on the levels that have one", () => {
    expect(
      audienceSummary(
        { ...NOBODY_CHOSEN, levels: ["2nde", "1re"], tracks: ["stmg"], chapterIds: ["ch1"] },
        SCHOOL,
      ),
    ).toBe("Seconde, Première technologique · Fonctions");
  });
});
