import { z } from "zod";

export const CONVERSATION_FILTERS = [
  "all",
  "unread",
  "direct",
  "lesson",
  "group",
  "support",
] as const;

export type ConversationFilter = (typeof CONVERSATION_FILTERS)[number];

/** The chosen filter, in the URL so a reload or the back button keeps it. */
export const messagesSearchSchema = z.object({
  filtre: z.enum(CONVERSATION_FILTERS).optional(),
});
