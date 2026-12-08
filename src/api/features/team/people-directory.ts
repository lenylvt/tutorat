import { and, eq, gte, isNull, max, or } from "drizzle-orm";

import { parisDate } from "../../../shared/calendar/paris-time";
import {
  classes,
  sessions,
  suspensions,
  tutorSubjects,
  userRoles,
  users,
} from "../../../shared/db/schema";
import type { Db } from "../../lib/db";

function groupByUser<Row>(rows: ReadonlyArray<Row>, userIdOf: (row: Row) => string) {
  const byUser = new Map<string, Array<Row>>();

  for (const row of rows) {
    const userId = userIdOf(row);
    const list = byUser.get(userId);

    if (list) {
      list.push(row);
    } else {
      byUser.set(userId, [row]);
    }
  }

  return byUser;
}

/** Everyone, with roles, class, tutor subjects and suspension: the team filters it on screen. */
export async function loadPeopleDirectory(db: Db) {
  const rows = await db
    .select({ user: users, classCode: classes.code })
    .from(users)
    .leftJoin(classes, eq(classes.id, users.classId))
    .orderBy(users.name);

  const roles = await db.select().from(userRoles);

  const subjects = await db.select().from(tutorSubjects);

  const active = await db
    .select({ userId: suspensions.userId, kind: suspensions.kind })
    .from(suspensions)
    .where(
      and(
        isNull(suspensions.liftedAt),
        or(isNull(suspensions.endsOn), gte(suspensions.endsOn, parisDate(new Date()))),
      ),
    );

  const lastSeen = await db
    .select({ userId: sessions.userId, updatedAt: max(sessions.updatedAt) })
    .from(sessions)
    .groupBy(sessions.userId);

  // Indexed by person once: matching each person against every row slowed the page as the lycée grew.
  const rolesOf = groupByUser(roles, (role) => role.userId);
  const subjectsOf = groupByUser(subjects, (subject) => subject.tutorId);
  const suspensionOf = new Map(active.map((suspension) => [suspension.userId, suspension.kind]));
  const lastSeenOf = new Map(lastSeen.map((session) => [session.userId, session.updatedAt]));

  return rows.map(({ user, classCode }) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    level: user.level,
    track: user.track,
    classId: user.classId,
    classCode,
    tutorStatus: user.tutorStatus,
    roles: (rolesOf.get(user.id) ?? []).map((role) => role.role),
    subjectIds: (subjectsOf.get(user.id) ?? []).map((subject) => subject.subjectId),
    suspension: suspensionOf.get(user.id) ?? null,
    lastSeenAt: lastSeenOf.get(user.id) ?? null,
    createdAt: user.createdAt,
  }));
}
