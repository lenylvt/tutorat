import { z } from "zod";

import { CONVERSATION_TYPES } from "../db/column-values";

/** "awaiting": support threads the team has not answered yet. */
export const TEAM_CONVERSATION_STATES = ["awaiting", "archived"] as const;

export const teamConversationFilterSchema = z.object({
  type: z.enum(CONVERSATION_TYPES).optional(),
  state: z.enum(TEAM_CONVERSATION_STATES).optional(),
});

export type TeamConversationFilter = z.infer<typeof teamConversationFilterSchema>;
