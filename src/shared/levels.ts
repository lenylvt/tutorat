import type { LEVELS, TRACKS } from "./db/schema";

export type Level = (typeof LEVELS)[number];

export type Track = (typeof TRACKS)[number];

export const LEVEL_LABELS = {
  "2nde": "Seconde",
  "1re": "Première",
  tle: "Terminale",
  alumni: "Ancien élève",
} satisfies Record<Level, string>;

export const TRACK_LABELS = { generale: "Générale", stmg: "STMG" } satisfies Record<Track, string>;

export const NEXT_LEVEL = {
  "2nde": "1re",
  "1re": "tle",
  tle: "alumni",
  alumni: "alumni",
} satisfies Record<Level, Level>;
