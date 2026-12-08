import type { LiveTopic } from "../../../shared/live";

/** Tells each person's open apps which data to re-read. Best effort: a failure is only logged. */
export async function publishLive(
  env: Env,
  userIds: Iterable<string>,
  topics: ReadonlyArray<LiveTopic>,
) {
  const recipients = [...new Set(userIds)];

  const results = await Promise.allSettled(
    recipients.map(async (userId) =>
      env.LIVE.get(env.LIVE.idFromName(userId)).publish({ topics: [...topics] }),
    ),
  );

  for (const result of results) {
    if (result.status === "rejected") {
      console.error(result.reason);
    }
  }
}
