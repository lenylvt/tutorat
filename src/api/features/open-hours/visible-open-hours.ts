import { and, eq, gte } from "drizzle-orm";

import { parisDate } from "../../../shared/calendar/paris-time";
import { lessons, openHours } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import type { Viewer } from "../../lib/viewer";
import { isInAudience } from "./is-in-audience";
import { loadAudiences } from "./load-audiences";

/** Upcoming Open Hours whose filters let this student in. */
export async function visibleOpenHourIds(db: Db, viewer: Viewer) {
  const upcoming = await db
    .select({ lessonId: openHours.lessonId })
    .from(openHours)
    .innerJoin(lessons, eq(lessons.id, openHours.lessonId))
    .where(and(gte(lessons.date, parisDate(new Date())), eq(lessons.status, "scheduled")));

  const ids = upcoming.map((row) => row.lessonId);

  const audiences = await loadAudiences(db, ids);

  return ids.filter((id) => {
    const audience = audiences.get(id);

    return audience !== undefined && isInAudience(viewer, audience.resolved);
  });
}
