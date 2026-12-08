import { describe, expect, it } from "vite-plus/test";

import { findMatches } from "./find-matches";

describe("findMatches", () => {
  it("ignores case and accents and gives ranges of the original text", () => {
    const text = "Une Élève a dit : élève !";

    expect(findMatches(text, "eleve").map(({ start, end }) => text.slice(start, end))).toEqual([
      "Élève",
      "élève",
    ]);
  });

  it("keeps ranges right after a decomposed accent", () => {
    // "é" written as "e" + a combining acute accent, as some keyboards paste it.
    const text = "café puis cafe";

    expect(findMatches(text, "cafe")).toEqual([
      { start: 0, end: 5 },
      { start: 11, end: 15 },
    ]);
  });

  it("finds nothing for a blank query", () => {
    expect(findMatches("bonjour", "  ")).toEqual([]);
  });
});
