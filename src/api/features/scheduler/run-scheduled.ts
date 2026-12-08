import { getDb } from "../../lib/db";
import { ensureSeeded } from "../../lib/seed/ensure-seeded";
import { purgeAbandonedUploads } from "../files/purge-abandoned-uploads";
import { generateGroupLessons } from "../groups/generate-lessons";
import { followUpRequests } from "./follow-up-requests";
import { sendReminders } from "./send-reminders";

/** Every 15 minutes: reminders, request follow-ups, the rolling group lessons and abandoned uploads. Each step runs even if another fails. */
export async function runScheduled(env: Env) {
  const db = getDb(env.DB);

  await ensureSeeded(db);

  const results = await Promise.allSettled([
    sendReminders(env, db),
    followUpRequests(env, db),
    generateGroupLessons(db),
    purgeAbandonedUploads(env, db),
  ]);

  for (const result of results) {
    if (result.status === "rejected") {
      console.error(result.reason);
    }
  }
}
