import { z } from "zod";

import { MESSAGE_REACTIONS } from "./db/column-values";

export const reactionSchema = z.enum(MESSAGE_REACTIONS);

export type Reaction = z.infer<typeof reactionSchema>;

/** How each reaction shows, and what a screen reader says for it. */
export const REACTION_LOOKS = {
  like: { emoji: "👍", label: "J’aime" },
  love: { emoji: "❤️", label: "J’adore" },
  laugh: { emoji: "😂", label: "Drôle" },
  wow: { emoji: "😮", label: "Surpris" },
} satisfies Record<Reaction, { emoji: string; label: string }>;
