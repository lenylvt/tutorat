import { z } from "zod";

/**
 * What changed for a person, named after the first part of the query keys that read it: the app
 * re-reads those queries, so the API stays the single source of what the data looks like.
 */
export const LIVE_TOPICS = [
  "session",
  "notifications",
  "requests",
  "lessons",
  "groups",
  "open-hours",
  "conversations",
  "chat-requests",
  "team",
  "tutor",
] as const;

export const liveTopicSchema = z.enum(LIVE_TOPICS);

export type LiveTopic = z.infer<typeof liveTopicSchema>;

// `signedOut` travels as a message, not as a close code: proxies between the app and the Worker
// (Vite's in dev) may swallow the code of a close the server starts.
export const liveEventSchema = z.union([
  z.object({ topics: z.array(liveTopicSchema) }),
  z.object({ signedOut: z.literal(true) }),
]);

export type LiveEvent = z.infer<typeof liveEventSchema>;
