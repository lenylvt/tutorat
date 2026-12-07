import { eq } from "drizzle-orm";

import {
  chapters,
  classes,
  holidays,
  languages,
  periods,
  rooms,
  schoolYears,
  settings,
  subjects,
} from "../../../shared/db/schema";
import type { Db } from "../db";
import { OFFICIAL_PROGRAMMES } from "./official-programmes";
import {
  DEFAULT_CLASSES,
  DEFAULT_LANGUAGES,
  DEFAULT_PERIODS,
  DEFAULT_SCHOOL_YEAR,
} from "./school-defaults";

const SEEDED_KEY = "seededAt";
// D1 caps bound parameters per statement, so rows go in small batches.
const BATCH = 10;

async function insertInBatches<Row>(
  rows: Array<Row>,
  insert: (batch: Array<Row>) => Promise<void>,
) {
  for (let start = 0; start < rows.length; start += BATCH) {
    await insert(rows.slice(start, start + BATCH));
  }
}

async function seed(db: Db) {
  const subjectRows = OFFICIAL_PROGRAMMES.map((subject, position) => ({
    id: crypto.randomUUID(),
    name: subject.name,
    track: subject.track ?? null,
    isOrientation: subject.isOrientation ?? false,
    position,
  }));

  await insertInBatches(subjectRows, async (batch) => {
    await db.insert(subjects).values(batch);
  });

  const chapterRows = OFFICIAL_PROGRAMMES.flatMap((subject, subjectIndex) =>
    subject.chapters.flatMap((group) =>
      group.titles.map((title, position) => ({
        subjectId: subjectRows[subjectIndex]?.id ?? "",
        level: group.level,
        track: group.track ?? null,
        position,
        title,
      })),
    ),
  );

  await insertInBatches(chapterRows, async (batch) => {
    await db.insert(chapters).values(batch);
  });

  const periodRows = [1, 2, 3, 4, 5].flatMap((dayOfWeek) =>
    DEFAULT_PERIODS.map(([startsAt, endsAt], index) => ({
      dayOfWeek,
      number: index + 1,
      startsAt,
      endsAt,
    })),
  );

  await insertInBatches(periodRows, async (batch) => {
    await db.insert(periods).values(batch);
  });

  await insertInBatches(
    DEFAULT_CLASSES.map((schoolClass, position) => ({ ...schoolClass, position })),
    async (batch) => {
      await db.insert(classes).values(batch);
    },
  );

  await db
    .insert(languages)
    .values(DEFAULT_LANGUAGES.map((name, position) => ({ name, position })));

  await db.insert(rooms).values({ name: "Salle d’études", capacity: 40, isDefault: true });

  const { holidays: holidayRows, ...year } = DEFAULT_SCHOOL_YEAR;

  const [schoolYear] = await db
    .insert(schoolYears)
    .values({ ...year, isCurrent: true })
    .returning({ id: schoolYears.id });

  if (schoolYear) {
    await db
      .insert(holidays)
      .values(holidayRows.map((holiday) => ({ ...holiday, schoolYearId: schoolYear.id })));
  }

  await db.insert(settings).values({ key: SEEDED_KEY, value: new Date().toISOString() });
}

let seeding: Promise<void> | undefined;

/** Fills an empty database with the starting programmes, bell schedule, classes and calendar, once. */
export async function ensureSeeded(db: Db) {
  seeding ??= (async () => {
    const [marker] = await db.select().from(settings).where(eq(settings.key, SEEDED_KEY));

    if (!marker) {
      await seed(db);
    }
  })();

  try {
    await seeding;
  } catch (error) {
    seeding = undefined;

    throw error;
  }
}
