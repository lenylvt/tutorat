import { and, eq, isNull } from "drizzle-orm";
import type { z } from "zod";

import { suspensions, userRoles, users } from "../../../shared/db/schema";
import type { Role } from "../../../shared/roles";
import type { suspensionSchema } from "../../../shared/team/people";
import { audit } from "../../lib/audit";
import type { Db } from "../../lib/db";
import { inList } from "../../lib/in-list";

/** Rewrites a person's roles; the Better Auth "admin" role follows ours so impersonation stays admin-only. */
export async function replaceRoles(db: Db, userId: string, roles: ReadonlyArray<Role>) {
  await db.delete(userRoles).where(eq(userRoles.userId, userId));

  if (roles.length > 0) {
    await db.insert(userRoles).values([...new Set(roles)].map((role) => ({ userId, role })));
  }

  await db
    .update(users)
    .set({ role: roles.includes("admin") ? "admin" : "user" })
    .where(eq(users.id, userId));

  if (roles.includes("teacher")) {
    // The team that names a teacher vouches for them: no tutor validation to wait for.
    await db.update(users).set({ tutorStatus: "active" }).where(eq(users.id, userId));
  }
}

/** Suspension or block, by hand only: an internal reason for the team, a message for the person. */
export async function suspendPerson(
  db: Db,
  actorId: string,
  userId: string,
  suspension: z.infer<typeof suspensionSchema>,
) {
  const [created] = await db
    .insert(suspensions)
    .values({
      userId,
      createdById: actorId,
      ...suspension,
      endsOn: suspension.kind === "blocked" ? null : suspension.endsOn,
    })
    .returning();

  await audit(db, actorId, {
    action: "user.suspend",
    targetType: "user",
    targetId: userId,
    after: created,
  });

  return created;
}

/** Lifts every suspension or block still open for these people, so each can use the app again. */
export async function liftSuspensions(db: Db, actorId: string, userIds: ReadonlyArray<string>) {
  const lifted = await db
    .update(suspensions)
    .set({ liftedAt: new Date() })
    .where(and(inList(suspensions.userId, userIds), isNull(suspensions.liftedAt)))
    .returning({ userId: suspensions.userId });

  for (const userId of new Set(lifted.map((row) => row.userId))) {
    await audit(db, actorId, { action: "user.unsuspend", targetType: "user", targetId: userId });
  }

  return lifted.length;
}
