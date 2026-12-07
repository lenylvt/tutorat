import { count, eq, inArray, or } from "drizzle-orm";

import { chapters, groups, lessons, requests } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";

function plural(total: number, word: string) {
  return `${total} ${word}${total > 1 ? "s" : ""}`;
}

/**
 * What keeps programme content from being deleted: lessons, requests and groups point at it
 * and form the history. Returns the refusal message, or null when nothing depends on it.
 */
export async function catalogUsageMessage(
  db: Db,
  target: { subjectId: string } | { chapterId: string },
) {
  const chapterIds =
    "chapterId" in target
      ? [target.chapterId]
      : (
          await db
            .select({ id: chapters.id })
            .from(chapters)
            .where(eq(chapters.subjectId, target.subjectId))
        ).map((chapter) => chapter.id);

  const subjectId = "subjectId" in target ? target.subjectId : null;

  const [lessonRow] = await db
    .select({ total: count() })
    .from(lessons)
    .where(
      or(
        chapterIds.length > 0 ? inArray(lessons.chapterId, chapterIds) : undefined,
        subjectId ? eq(lessons.subjectId, subjectId) : undefined,
      ),
    );

  const [requestRow] =
    chapterIds.length > 0
      ? await db
          .select({ total: count() })
          .from(requests)
          .where(inArray(requests.chapterId, chapterIds))
      : [{ total: 0 }];

  const [groupRow] = subjectId
    ? await db.select({ total: count() }).from(groups).where(eq(groups.subjectId, subjectId))
    : [{ total: 0 }];

  const uses = [
    { total: lessonRow?.total ?? 0, word: "séance" },
    { total: requestRow?.total ?? 0, word: "demande" },
    { total: groupRow?.total ?? 0, word: "groupe" },
  ].filter((use) => use.total > 0);

  if (uses.length === 0) {
    return null;
  }

  return `Utilisé par ${uses.map((use) => plural(use.total, use.word)).join(", ")} : désactivez-le plutôt, l’historique en dépend.`;
}
