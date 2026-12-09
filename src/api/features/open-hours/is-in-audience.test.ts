import { describe, expect, it } from "vite-plus/test";

import { isInAudience } from "./is-in-audience";
import type { ResolvedAudience } from "./is-in-audience";

const EVERYONE: ResolvedAudience = {
  levels: [],
  tracks: [],
  classes: [],
  chapters: [],
  subjectTrack: null,
};

const SECONDE = { level: "2nde", track: null, classId: "2a" } as const;
const PREMIERE_STMG = { level: "1re", track: "stmg", classId: "1s" } as const;

describe("isInAudience", () => {
  it("lets every student in when no filter is set", () => {
    expect(isInAudience(SECONDE, EVERYONE)).toBe(true);
    expect(isInAudience(PREMIERE_STMG, EVERYONE)).toBe(true);
  });

  it("leaves out people who are not pupils", () => {
    expect(isInAudience({ level: null, track: null, classId: null }, EVERYONE)).toBe(false);
    expect(isInAudience({ level: "alumni", track: null, classId: null }, EVERYONE)).toBe(false);
  });

  it("matches the level, the voie and the class", () => {
    expect(isInAudience(SECONDE, { ...EVERYONE, levels: ["1re"] })).toBe(false);
    expect(isInAudience(PREMIERE_STMG, { ...EVERYONE, levels: ["1re"] })).toBe(true);
    expect(isInAudience(SECONDE, { ...EVERYONE, tracks: ["stmg"] })).toBe(false);
    expect(isInAudience(PREMIERE_STMG, { ...EVERYONE, tracks: ["stmg"] })).toBe(true);
  });

  it("lets only the classes chosen in, when nothing else is", () => {
    const twoB = { ...EVERYONE, classes: [{ id: "2b", level: "2nde" }] } as const;

    expect(isInAudience(SECONDE, twoB)).toBe(false);
    expect(isInAudience(PREMIERE_STMG, twoB)).toBe(false);

    expect(
      isInAudience(SECONDE, {
        ...EVERYONE,
        classes: [
          { id: "2a", level: "2nde" },
          { id: "2b", level: "2nde" },
        ],
      }),
    ).toBe(true);
  });

  it("narrows only the level a class belongs to", () => {
    const audience = {
      ...EVERYONE,
      levels: ["2nde", "1re"],
      classes: [{ id: "2b", level: "2nde" }],
    } as const;

    expect(isInAudience(SECONDE, audience)).toBe(false);
    expect(isInAudience({ ...SECONDE, classId: "2b" }, audience)).toBe(true);
    expect(isInAudience(PREMIERE_STMG, audience)).toBe(true);
  });

  it("narrows only the levels that have a voie", () => {
    const audience = { ...EVERYONE, levels: ["2nde", "1re"], tracks: ["generale"] } as const;

    expect(isInAudience(SECONDE, audience)).toBe(true);
    expect(isInAudience(PREMIERE_STMG, audience)).toBe(false);
    expect(isInAudience({ ...PREMIERE_STMG, track: "generale" }, audience)).toBe(true);
  });

  it("reaches the pupils a chapter is taught to", () => {
    const generalOnly = { ...EVERYONE, chapters: [{ level: "1re", track: "generale" }] } as const;
    const everyPremiere = { ...EVERYONE, chapters: [{ level: "1re", track: null }] } as const;

    expect(isInAudience(PREMIERE_STMG, generalOnly)).toBe(false);
    expect(isInAudience(PREMIERE_STMG, everyPremiere)).toBe(true);
    expect(isInAudience(SECONDE, everyPremiere)).toBe(false);
  });

  it("keeps a one-voie subject to that voie", () => {
    expect(isInAudience(SECONDE, { ...EVERYONE, subjectTrack: "stmg" })).toBe(false);
    expect(isInAudience(PREMIERE_STMG, { ...EVERYONE, subjectTrack: "stmg" })).toBe(true);
  });
});
