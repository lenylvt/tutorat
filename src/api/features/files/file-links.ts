import { and, eq, isNull } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";

import { fileLinks, files } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { inList } from "../../lib/in-list";

type TargetType = (typeof fileLinks.$inferSelect)["targetType"];

/** Attaches files from the owner's library to a lesson, a message, a group or a request. */
export async function linkFiles(
  db: Db,
  ownerId: string,
  fileIds: ReadonlyArray<string>,
  targetType: TargetType,
  targetId: string,
) {
  if (fileIds.length === 0) {
    return;
  }

  const owned = await db
    .select({ id: files.id })
    .from(files)
    .where(and(inList(files.id, fileIds), eq(files.ownerId, ownerId), isNull(files.deletedAt)));

  if (owned.length !== new Set(fileIds).size) {
    throw new HTTPException(400, { message: "Un des fichiers n’est pas dans votre bibliothèque." });
  }

  await db
    .insert(fileLinks)
    .values(owned.map((file) => ({ fileId: file.id, targetType, targetId })));
}

/** Uploaded, undeleted files attached to some targets. */
export async function linkedFiles(
  db: Db,
  targetType: TargetType,
  targetIds: ReadonlyArray<string>,
) {
  if (targetIds.length === 0) {
    return [];
  }

  return db
    .select({
      id: files.id,
      name: files.name,
      contentType: files.contentType,
      size: files.size,
      ownerId: files.ownerId,
      targetId: fileLinks.targetId,
    })
    .from(fileLinks)
    .innerJoin(files, eq(files.id, fileLinks.fileId))
    .where(
      and(
        eq(fileLinks.targetType, targetType),
        inList(fileLinks.targetId, targetIds),
        eq(files.isUploaded, true),
        isNull(files.deletedAt),
      ),
    );
}

/** Puts what was attached to one thing on another too: a question's photo on its first message. */
export async function copyFileLinks(
  db: Db,
  from: { targetType: TargetType; targetId: string },
  to: { targetType: TargetType; targetId: string },
) {
  const links = await db
    .select({ fileId: fileLinks.fileId })
    .from(fileLinks)
    .where(and(eq(fileLinks.targetType, from.targetType), eq(fileLinks.targetId, from.targetId)));

  if (links.length > 0) {
    await db.insert(fileLinks).values(links.map((link) => ({ fileId: link.fileId, ...to })));
  }
}
