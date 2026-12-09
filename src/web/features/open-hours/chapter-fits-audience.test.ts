import { describe, expect, it } from "vite-plus/test";

import { chapterFitsAudience } from "./chapter-fits-audience";

const EVERYONE = { levels: [], tracks: [] };

describe("chapterFitsAudience", () => {
  it("lets every open chapter in when nothing is chosen", () => {
    expect(chapterFitsAudience({ active: true, level: "1re", track: null }, EVERYONE)).toBe(true);
  });

  it("leaves out closed chapters", () => {
    expect(chapterFitsAudience({ active: false, level: "1re", track: null }, EVERYONE)).toBe(false);
  });

  it("keeps only the levels chosen", () => {
    const audience = { levels: ["2nde" as const], tracks: [] };

    expect(chapterFitsAudience({ active: true, level: "2nde", track: null }, audience)).toBe(true);
    expect(chapterFitsAudience({ active: true, level: "tle", track: null }, audience)).toBe(false);
  });

  it("keeps chapters of every voie and of the voies chosen", () => {
    const audience = { levels: [], tracks: ["stmg" as const] };

    expect(chapterFitsAudience({ active: true, level: "1re", track: null }, audience)).toBe(true);
    expect(chapterFitsAudience({ active: true, level: "1re", track: "stmg" }, audience)).toBe(true);

    expect(chapterFitsAudience({ active: true, level: "1re", track: "generale" }, audience)).toBe(
      false,
    );
  });
});
