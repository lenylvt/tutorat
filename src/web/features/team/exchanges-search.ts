import { z } from "zod";

import { TEAM_CONVERSATION_STATES } from "@/shared/team/conversation-filter";

export const EXCHANGES_TABS = ["support", "signalements", "conversations"] as const;

/** The open tab and its filters, in the URL so a reload or a shared link keeps them. */
export const exchangesSearchSchema = z.object({
  onglet: z.enum(EXCHANGES_TABS).optional(),
  type: z.enum(["lesson", "group", "direct", "support"]).optional(),
  etat: z.enum(TEAM_CONVERSATION_STATES).optional(),
});

export type ExchangesSearch = z.infer<typeof exchangesSearchSchema>;
