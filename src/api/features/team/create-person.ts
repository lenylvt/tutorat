import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { z } from "zod";

import { allowedEmails, users } from "../../../shared/db/schema";
import { canChangeRole } from "../../../shared/roles";
import type { newPersonSchema } from "../../../shared/team/new-person";
import { audit } from "../../lib/audit";
import type { Db } from "../../lib/db";
import type { Viewer } from "../../lib/viewer";
import { replaceRoles } from "./apply-suspension";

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
    throw new HTTPException(409, { message: "Un compte existe déjà avec cette adresse." });
  }

  const isTutoring = input.roles.some((role) => role === "tutor" || role === "teacher");

  const [person] = await db
    .insert(users)
    .values({
      email: input.email,
      name: input.name,
      level: input.level,
      track: input.track,
      classId: input.classId,
      // The team that names a tutor vouches for them, as for a teacher.
      tutorStatus: isTutoring ? "active" : "none",
    })
    .returning({ id: users.id });

  if (!person) {
    throw new Error("Person not created");
  }

  await replaceRoles(db, person.id, input.roles);

  // With access restricted to the list, the new address must be on it to sign in.
  await db.insert(allowedEmails).values({ email: input.email }).onConflictDoNothing();

  await audit(db, actor.id, {
    action: "person.create",
    targetType: "user",
    targetId: person.id,
    after: input,
  });

  return person;
}
