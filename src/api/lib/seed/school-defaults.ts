import type { Level, Track } from "../../../shared/levels";

/** The bell schedule the staff starts from: 55-minute periods from 8h05, editable in the calendar. */
export const DEFAULT_PERIODS = [
  ["08:05", "09:00"],
  ["09:00", "09:55"],
  ["10:10", "11:05"],
  ["11:05", "12:00"],
  ["12:00", "12:55"],
  ["12:55", "13:50"],
  ["13:50", "14:45"],
  ["15:00", "15:55"],
  ["15:55", "16:50"],
  ["16:50", "17:45"],
] as const;

/** Zone C, 2026-2027: holidays run from the first Saturday off to the last Sunday off. */
export const DEFAULT_SCHOOL_YEAR = {
  label: "2026-2027",
  startsOn: "2026-09-01",
  endsOn: "2027-07-03",
  firstWeekAOn: "2026-08-31",
  holidays: [
    { label: "Toussaint", startsOn: "2026-10-17", endsOn: "2026-11-01" },
    { label: "Noël", startsOn: "2026-12-19", endsOn: "2027-01-03" },
    { label: "Hiver", startsOn: "2027-02-06", endsOn: "2027-02-21" },
    { label: "Printemps", startsOn: "2027-04-03", endsOn: "2027-04-18" },
  ],
};

type SeedClass = { name: string; code: string; level: Level; track: Track | null };

function series(count: number, make: (number: number) => SeedClass) {
  return Array.from({ length: count }, (_, index) => make(index + 1));
}

export const DEFAULT_CLASSES: Array<SeedClass> = [
  ...series(10, (n) => ({ name: `Seconde ${n}`, code: `2N${n}`, level: "2nde", track: null })),
  ...series(8, (n) => ({ name: `Première ${n}`, code: `1G${n}`, level: "1re", track: "generale" })),
  ...series(2, (n) => ({
    name: `Première STMG ${n}`,
    code: `1ST${n}`,
    level: "1re",
    track: "stmg",
  })),
  ...series(8, (n) => ({
    name: `Terminale ${n}`,
    code: `TG${n}`,
    level: "tle",
    track: "generale",
  })),
  ...series(2, (n) => ({
    name: `Terminale STMG ${n}`,
    code: `TST${n}`,
    level: "tle",
    track: "stmg",
  })),
];

export const DEFAULT_LANGUAGES = ["Anglais", "Espagnol", "Allemand", "Italien"];
