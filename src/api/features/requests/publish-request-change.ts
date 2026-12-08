import type { Db } from "../../lib/db";
import { eligibleTutors } from "../../lib/schedule/eligible-tutors";
import { publishLive } from "../live/publish-live";

/**
 * A request left the open list (taken or cancelled): every tutor who could see it drops it from
 * their inbox at once, so nobody tries to accept a request that is gone.
 */
export async function publishRequestChange(
  env: Env,
  db: Db,
  change: { chapterId: string; studentIds: ReadonlyArray<string> },
) {
  const tutors = await eligibleTutors(db, change.chapterId);

  await publishLive(env, [...change.studentIds, ...tutors.map((tutor) => tutor.id)], ["requests"]);
}
