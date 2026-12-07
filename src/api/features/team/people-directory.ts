import { and, desc, eq, gte, isNull, or } from "drizzle-orm";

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
    .select({ userId: sessions.userId, updatedAt: sessions.updatedAt })
    .from(sessions)
    .orderBy(desc(sessions.updatedAt));

  return rows.map(({ user, classCode }) => ({
    id: user.id,
    name: user.name,
    identifiant: user.identifiant,
    level: user.level,
    track: user.track,
    classId: user.classId,
    classCode,
    tutorStatus: user.tutorStatus,
    roles: roles.filter((role) => role.userId === user.id).map((role) => role.role),
    subjectIds: subjects
      .filter((subject) => subject.tutorId === user.id)
      .map((subject) => subject.subjectId),
    suspension: active.find((suspension) => suspension.userId === user.id)?.kind ?? null,
    lastSeenAt: lastSeen.find((session) => session.userId === user.id)?.updatedAt ?? null,
    createdAt: user.createdAt,
  }));
}
