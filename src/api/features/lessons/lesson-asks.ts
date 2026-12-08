import { and, asc, eq } from "drizzle-orm";

import { requests, users } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { linkedFiles } from "../files/file-links";

/** What each student wrote or attached when asking for this lesson, so its tutor can prepare. */
export async function lessonAsks(db: Db, lessonId: string) {
  const asks = await db
    .select({
      id: requests.id,
      studentId: requests.studentId,
      studentName: users.name,
      message: requests.message,
    })
    .from(requests)
    .innerJoin(users, eq(users.id, requests.studentId))
    .where(and(eq(requests.lessonId, lessonId), eq(requests.status, "accepted")))
    .orderBy(asc(requests.createdAt));

  const files = await linkedFiles(
    db,
    "request",
    asks.map((ask) => ask.id),
  );

  return asks
    .map((ask) => ({ ...ask, files: files.filter((file) => file.targetId === ask.id) }))
    .filter((ask) => ask.message !== null || ask.files.length > 0);
}
