import { and, eq, inArray } from "drizzle-orm";

import { cancellations, requests, userRoles, users } from "../../../shared/db/schema";
import type { Features } from "../../../shared/settings";
import type { Db } from "../../lib/db";
import { publishLive } from "../live/publish-live";
import { publishRequestChange } from "../requests/publish-request-change";

// Rows per insert, so the bound parameters stay under D1's limit of 100.
const ROLE_ROWS = 40;
const CANCELLATION_ROWS = 20;

const CANCEL_NOTE = "Aide aux terminales désactivée par l’équipe.";

function usersOfLevel(db: Db, level: "1re" | "tle") {
  return db.select({ id: users.id }).from(users).where(eq(users.level, level));
}

async function giveFinalYearsStudentRole(db: Db) {
  const finalYears = await usersOfLevel(db, "tle");

  for (let start = 0; start < finalYears.length; start += ROLE_ROWS) {
    await db
      .insert(userRoles)
      .values(
        finalYears
          .slice(start, start + ROLE_ROWS)
          .map((user) => ({ userId: user.id, role: "student" as const })),
      )
      .onConflictDoNothing();
  }

  return finalYears.map((user) => user.id);
}

async function takeFinalYearsStudentRole(db: Db, actorId: string) {
  const removed = await db
    .delete(userRoles)
    .where(and(eq(userRoles.role, "student"), inArray(userRoles.userId, usersOfLevel(db, "tle"))))
    .returning({ userId: userRoles.userId });

  // Their waiting requests go too: nobody may answer a pupil the lycée no longer helps.
  const cancelled = await db
    .update(requests)
    .set({ status: "cancelled" })
    .where(and(eq(requests.status, "open"), inArray(requests.studentId, usersOfLevel(db, "tle"))))
    .returning({ id: requests.id, chapterId: requests.chapterId });

  for (let start = 0; start < cancelled.length; start += CANCELLATION_ROWS) {
    await db
      .insert(cancellations)
      .values(
        cancelled
          .slice(start, start + CANCELLATION_ROWS)
          .map((request) => ({ requestId: request.id, userId: actorId, note: CANCEL_NOTE })),
      );
  }

  return { userIds: removed.map((row) => row.userId), cancelled };
}

async function takeFirstYearsTutorRole(db: Db) {
  const removed = await db
    .delete(userRoles)
    .where(and(eq(userRoles.role, "tutor"), inArray(userRoles.userId, usersOfLevel(db, "1re"))))
    .returning({ userId: userRoles.userId });

  // Chapters and availability are kept, so switching the feature back on restores them as they were.
  await db.update(users).set({ tutorStatus: "none" }).where(eq(users.level, "1re"));

  return removed.map((row) => row.userId);
}

/**
 * Roles are set when a pupil picks their class; a feature switch changes the rule for everyone
 * already signed up too. Turning "premières tuteurs" on changes nobody: each première chooses
 * from their profile. Lessons already planned are never touched.
 */
export async function applyFeatureRoles(
  env: Env,
  db: Db,
  actorId: string,
  change: { before: Features; after: Features },
) {
  const summary = { studentsAdded: 0, studentsRemoved: 0, requestsCancelled: 0, tutorsRemoved: 0 };
  const affected = new Set<string>();
  const chapterIds = new Set<string>();

  if (!change.before.finalYearStudents && change.after.finalYearStudents) {
    const added = await giveFinalYearsStudentRole(db);

    summary.studentsAdded = added.length;

    added.forEach((id) => affected.add(id));
  }

  if (change.before.finalYearStudents && !change.after.finalYearStudents) {
    const { userIds, cancelled } = await takeFinalYearsStudentRole(db, actorId);

    summary.studentsRemoved = userIds.length;

    summary.requestsCancelled = cancelled.length;

    userIds.forEach((id) => affected.add(id));

    cancelled.forEach((request) => chapterIds.add(request.chapterId));
  }

  if (change.before.firstYearTutors && !change.after.firstYearTutors) {
    const removed = await takeFirstYearsTutorRole(db);

    summary.tutorsRemoved = removed.length;

    removed.forEach((id) => affected.add(id));
  }

  return {
    summary,
    afterResponse: async () => {
      await publishLive(env, affected, ["session", "requests", "lessons"]);

      for (const chapterId of chapterIds) {
        await publishRequestChange(env, db, { chapterId, studentIds: [] });
      }
    },
  };
}
