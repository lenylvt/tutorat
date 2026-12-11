import { z } from "zod";

import { CONVERSATION_TYPES } from "../db/column-values";

/** "awaiting": support threads the team has not answered yet. Deleted ones show only under "deleted". */
export const TEAM_CONVERSATION_STATES = ["awaiting", "archived", "deleted"] as const;

export const teamConversationFilterSchema = z.object({
  type: z.enum(CONVERSATION_TYPES).optional(),
  state: z.enum(TEAM_CONVERSATION_STATES).optional(),
});

export type TeamConversationFilter = z.infer<typeof teamConversationFilterSchema>;
