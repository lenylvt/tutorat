import type { LEVELS, TRACKS } from "./db/column-values";

export type Level = (typeof LEVELS)[number];

export type Track = (typeof TRACKS)[number];

export const LEVEL_LABELS = {
  "2nde": "Seconde",
  "1re": "Première",
  tle: "Terminale",
  alumni: "Ancien élève",
} satisfies Record<Level, string>;

// "stmg" is the lycée's voie technologique; the label names the voie, as pupils say it.
export const TRACK_LABELS = { generale: "Générale", stmg: "Technologique" } satisfies Record<
  Track,
  string
>;

/** Only première and terminale split into voies. */
export function hasTrack(level: Level | null) {
  return level === "1re" || level === "tle";
}

export const NEXT_LEVEL = {
  "2nde": "1re",
  "1re": "tle",
  tle: "alumni",
  alumni: "alumni",
} satisfies Record<Level, Level>;
