import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { z } from "zod";

import { allowedEmails, auditLog, userRoles, users } from "../../../../shared/db/schema";
import { canChangeRole, canTutor } from "../../../../shared/roles";
import type { newPersonSchema } from "../../../../shared/team/new-person";
import type { Db } from "../../../lib/db";
import type { Viewer } from "../../../lib/viewer";

/**
 * An account made by hand, for someone the team plans lessons for before they ever sign in. They
 * sign in later with this address and go through their first visit as anyone else.
 */
export async function createPerson(db: Db, actor: Viewer, input: z.infer<typeof newPersonSchema>) {
  if (input.roles.some((role) => !canChangeRole(actor.roles, role))) {
    throw new HTTPException(403, { message: "Seul l’admin donne un rôle de l’équipe." });
  }

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, input.email));

  if (existing) {
    throw new HTTPException(409, { message: "Un compte existe déjà avec cet identifiant." });
  }

  const id = crypto.randomUUID();

  // An import can stop between people, never halfway through one account.
  await db.batch([
    db.insert(users).values({
      id,
      email: input.email,
      name: input.name,
      level: input.level,
      track: input.track,
      classId: input.classId,
      role: input.roles.includes("admin") ? "admin" : "user",
      tutorStatus: canTutor(input.roles) ? "active" : "none",
    }),
    db.insert(userRoles).values([...new Set(input.roles)].map((role) => ({ userId: id, role }))),
    db.insert(allowedEmails).values({ email: input.email }).onConflictDoNothing(),
    db.insert(auditLog).values({
      actorId: actor.id,
      action: "person.create",
      targetType: "user",
      targetId: id,
      after: input,
    }),
  ]);

  return { id };
}
