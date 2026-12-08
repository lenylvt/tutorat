import type { LiveTopic } from "../../../shared/live";
import { inEu } from "../../lib/in-eu";

/** Tells each person's open apps which data to re-read. Best effort: a failure is only logged. */
export async function publishLive(
  env: Env,
  userIds: Iterable<string>,
  topics: ReadonlyArray<LiveTopic>,
) {
  const recipients = [...new Set(userIds)];

  const results = await Promise.allSettled(
    recipients.map(async (userId) =>
      inEu(env.LIVE)
        .getByName(userId)
        .publish({ topics: [...topics] }),
    ),
  );

  for (const result of results) {
    if (result.status === "rejected") {
      console.error(result.reason);
    }
  }
}

/** Closes the open apps of people the team just signed out, so none keeps running on its socket. */
export async function disconnectLive(env: Env, userIds: Iterable<string>) {
  const results = await Promise.allSettled(
    [...new Set(userIds)].map(async (userId) => inEu(env.LIVE).getByName(userId).disconnect()),
  );

  for (const result of results) {
    if (result.status === "rejected") {
      console.error(result.reason);
    }
  }
}
