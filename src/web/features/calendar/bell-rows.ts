import type { TeamCalendar } from "./calendar-queries";

export type BellRow = { number: number; startsAt: string; endsAt: string; days: Array<number> };

export const WEEK_DAYS = [
  { day: 1, label: "Lun" },
  { day: 2, label: "Mar" },
  { day: 3, label: "Mer" },
  { day: 4, label: "Jeu" },
  { day: 5, label: "Ven" },
  { day: 6, label: "Sam" },
] as const;

/**
 * The bell schedule is stored per day, but lycées ring the same hours every day: one row per
 * period number, with the days it exists on. The first day's times stand for the row.
 */
export function toBellRows(periods: TeamCalendar["periods"]) {
  const rows = new Map<number, BellRow>();

  for (const period of periods.toSorted((left, right) => left.dayOfWeek - right.dayOfWeek)) {
    const row = rows.get(period.number);

    if (row) {
      row.days.push(period.dayOfWeek);
    } else {
      rows.set(period.number, {
        number: period.number,
        startsAt: period.startsAt,
        endsAt: period.endsAt,
        days: [period.dayOfWeek],
      });
    }
  }

  return [...rows.values()].toSorted((left, right) => left.number - right.number);
}

export function fromBellRows(rows: Array<BellRow>) {
  return rows.flatMap((row) =>
    row.days.map((dayOfWeek) => ({
      id: `${dayOfWeek}-${row.number}`,
      dayOfWeek,
      number: row.number,
      startsAt: row.startsAt,
      endsAt: row.endsAt,
    })),
  );
}

/** The first problem a row has, in words, or null. */
export function bellRowProblem(row: BellRow) {
  if (row.startsAt === "" || row.endsAt === "") {
    return `Heure ${row.number} : indiquez le début et la fin.`;
  }

  if (row.startsAt >= row.endsAt) {
    return `Heure ${row.number} : la fin suit le début.`;
  }

  return null;
}
