import { and, eq, isNull, lt } from "drizzle-orm";

import { files } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { inList } from "../../lib/in-list";

const ABANDONED_AFTER_MS = 24 * 60 * 60 * 1000;
// R2 deletes at most 1,000 keys per call; the next run takes the rest.
const PURGE_BATCH = 1000;

/**
 * Files registered but never confirmed a day later: the upload failed or the tab closed. Their bytes
 * may still sit in R2, where nobody can list or delete them, so they go.
 */
export async function purgeAbandonedUploads(env: Env, db: Db) {
  const abandoned = await db
    .select({ id: files.id, r2Key: files.r2Key })
    .from(files)
    .where(
      and(
        eq(files.isUploaded, false),
        isNull(files.deletedAt),
        lt(files.createdAt, new Date(Date.now() - ABANDONED_AFTER_MS)),
      ),
    )
    .limit(PURGE_BATCH);

  if (abandoned.length === 0) {
    return;
  }

  await env.FILES.delete(abandoned.map((file) => file.r2Key));

  await db
    .update(files)
    .set({ deletedAt: new Date() })
    .where(
      inList(
        files.id,
        abandoned.map((file) => file.id),
      ),
    );
}
