import { and, desc, eq, exists, gte, isNull, or, sql } from "drizzle-orm";

import { parisDate } from "../../../shared/calendar/paris-time";
import { alerts, reports, requests, users } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";

/**
 * Unresolved alerts whose cause is still there. Nothing resolves an alert when its cause goes away
 * (a tutor accepts the request, the team validates the tutor), so the check happens on read.
 */
export async function loadOpenAlerts(db: Db) {
  const today = parisDate(new Date());

  return db
    .select()
    .from(alerts)
    .where(
      and(
        isNull(alerts.resolvedAt),
        or(
          and(
            eq(alerts.kind, "request_unanswered"),
            exists(
              db
                .select({ id: requests.id })
                .from(requests)
                .where(and(eq(requests.id, alerts.targetId), eq(requests.status, "open"))),
            ),
          ),
          and(
            eq(alerts.kind, "tutor_pending"),
            exists(
              db
                .select({ id: users.id })
                .from(users)
                .where(and(eq(users.id, alerts.targetId), eq(users.tutorStatus, "pending"))),
            ),
          ),
          and(
            eq(alerts.kind, "report"),
            exists(
              db
                .select({ id: reports.id })
                .from(reports)
                .where(and(eq(reports.id, alerts.targetId), eq(reports.status, "open"))),
            ),
          ),
          // The target is `<roomId>:<date>:<period>`: a crowded slot stops mattering once its day is over.
          and(
            eq(alerts.kind, "room_full"),
            gte(sql`substr(${alerts.targetId}, instr(${alerts.targetId}, ':') + 1, 10)`, today),
          ),
        ),
      ),
    )
    .orderBy(desc(alerts.createdAt))
    .limit(50);
}
