import type { Context } from "hono";

import type { AppEnv } from "./app-env";

/** Runs work after the response (notifications, broadcasts), logging its failure instead of losing it. */
export function inBackground(c: Context<AppEnv>, work: Promise<unknown>) {
  const logged = work.catch((error: unknown) => {
    console.error(error);
  });

  try {
    c.executionCtx.waitUntil(logged);
  } catch (error) {
    // Outside the Workers runtime (tests) there is no execution context: the promise still runs.
    console.warn("No execution context, background work runs unattached.", error);
  }
}
