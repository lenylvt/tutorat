import { auditLog } from "../../shared/db/schema";
import type { Db } from "./db";

type AuditEntry = {
  action: string;
  targetType: string;
  targetId?: string | null;
  before?: unknown;
  after?: unknown;
};

/** Every team action lands in the journal: who, what, on what, before and after. */
export async function audit(db: Db, actorId: string, entry: AuditEntry) {
  await db.insert(auditLog).values({
    actorId,
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId ?? null,
    before: entry.before ?? null,
    after: entry.after ?? null,
  });
}
