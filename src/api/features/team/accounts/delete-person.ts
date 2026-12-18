import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { allowedEmails, auditLog, files, users } from "../../../../shared/db/schema";
import type { Db } from "../../../lib/db";

export async function deletePerson(db: Db, actorId: string, id: string) {
  if (actorId === id) {
    throw new HTTPException(403, { message: "Vous ne pouvez pas supprimer votre propre compte." });
  }

  const [person] = await db.select({ email: users.email }).from(users).where(eq(users.id, id));

  if (!person) {
    throw new HTTPException(404, { message: "Personne introuvable." });
  }

  // D1 rolls back the entire batch if shared history still references this account.
  try {
    const [uploads] = await db.batch([
      db.select({ key: files.r2Key }).from(files).where(eq(files.ownerId, id)),
      db.delete(allowedEmails).where(eq(allowedEmails.email, person.email)),
      db.delete(users).where(eq(users.id, id)),
      db
        .insert(auditLog)
        .values({ actorId, action: "person.delete", targetType: "user", targetId: id }),
    ]);

    return uploads.map((upload) => upload.key);
  } catch (error) {
    if (error instanceof Error && error.message.includes("FOREIGN KEY constraint failed")) {
      throw new HTTPException(409, {
        message:
          "Ce compte est lié à un historique partagé. Suspendez-le pour bloquer son activité.",
      });
    }

    throw error;
  }
}
