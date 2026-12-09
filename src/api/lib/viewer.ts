import { and, eq, gte, isNull, or } from "drizzle-orm";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";

import { parisDate } from "../../shared/calendar/paris-time";
import { TUTORING_ROLES } from "../../shared/db/column-values";
import { classes, suspensions, userRoles, users } from "../../shared/db/schema";
import type { Role } from "../../shared/roles";
import type { AppEnv } from "./app-env";
import type { Db } from "./db";

/** The signed-in person: profile, roles and any suspension in force. */
export async function loadViewer(db: Db, userId: string) {
  const [row] = await db
    .select({ user: users, classCode: classes.code, className: classes.name })
    .from(users)
    .leftJoin(classes, eq(classes.id, users.classId))
    .where(eq(users.id, userId));

  if (!row) {
    return null;
  }

  const roleRows = await db
    .select({ role: userRoles.role })
    .from(userRoles)
    .where(eq(userRoles.userId, userId));

  const [suspension] = await db
    .select({
      endsOn: suspensions.endsOn,
      messageToUser: suspensions.messageToUser,
    })
    .from(suspensions)
    .where(
      and(
        eq(suspensions.userId, userId),
        isNull(suspensions.liftedAt),
        or(isNull(suspensions.endsOn), gte(suspensions.endsOn, parisDate(new Date()))),
      ),
    )
    .limit(1);

  const { user } = row;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    level: user.level,
    track: user.track,
    classId: user.classId,
    classCode: row.classCode,
    className: row.className,
    tutorStatus: user.tutorStatus,
    maxStudents: user.maxStudents,
    infoAcceptedAt: user.infoAcceptedAt,
    onboardedAt: user.onboardedAt,
    installSkippedAt: user.installSkippedAt,
    roles: roleRows.map(({ role }) => role),
    suspension: suspension ?? null,
  };
}

export type Viewer = NonNullable<Awaited<ReturnType<typeof loadViewer>>>;

export function requireViewer(c: Context<AppEnv>) {
  const viewer = c.get("viewer");

  if (!viewer) {
    throw new HTTPException(401, { message: "Connectez-vous pour continuer." });
  }

  return viewer;
}

export function requireRole(c: Context<AppEnv>, ...roles: Array<Role>) {
  const viewer = requireViewer(c);

  if (!viewer.roles.some((role) => roles.includes(role))) {
    throw new HTTPException(403, { message: "Cette page est réservée." });
  }

  return viewer;
}

/** Tutors and teachers: both take requests, give lessons and run groups. */
export function requireTutoring(c: Context<AppEnv>) {
  return requireRole(c, ...TUTORING_ROLES);
}

/** A suspended account can read, but neither ask nor accept anything; the team still acts for it. */
export function requireActive(c: Context<AppEnv>) {
  const viewer = requireViewer(c);

  if (viewer.suspension && c.get("actor") === null) {
    throw new HTTPException(403, { message: viewer.suspension.messageToUser });
  }

  return viewer;
}
