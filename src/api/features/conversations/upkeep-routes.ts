import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import { canDeleteConversation } from "../../../shared/conversation/can-delete-conversation";
import { isTeam } from "../../../shared/roles";
import type { AppEnv } from "../../lib/app-env";
import { inBackground } from "../../lib/in-background";
import { requireActive, requireViewer } from "../../lib/viewer";
import { publishLive } from "../live/publish-live";
import { loadConversationAccess } from "./conversation-access";
import {
  announceVisibility,
  hideConversation,
  restoreConversation,
} from "./conversation-visibility";
import { markConversationRead, markConversationUnread } from "./read-state";

/** Tidying one's list: mark read or unread, delete, restore. */
export const conversationUpkeepRoutes = new Hono<AppEnv>()
  .post("/:id/read", async (c) => {
    const viewer = requireViewer(c);

    await markConversationRead(c.get("db"), viewer.id, c.req.param("id"));

    inBackground(c, publishLive(c.env, [viewer.id], ["conversations"]));

    return c.body(null, 204);
  })
  .delete("/:id/read", async (c) => {
    const viewer = requireViewer(c);

    await markConversationUnread(c.get("db"), viewer.id, c.req.param("id"));

    inBackground(c, publishLive(c.env, [viewer.id], ["conversations"]));

    return c.body(null, 204);
  })
  // Deleting hides the conversation from everyone in it; the team keeps it and can restore it.
  .delete("/:id", async (c) => {
    const viewer = requireActive(c);
    const db = c.get("db");

    const { conversation, isMember } = await loadConversationAccess(db, viewer, c.req.param("id"));

    if (!canDeleteConversation({ type: conversation.type, isMember }, isTeam(viewer.roles))) {
      throw new HTTPException(403, { message: "Vous ne pouvez pas supprimer cette conversation." });
    }

    await hideConversation(db, viewer, conversation.id);

    inBackground(c, announceVisibility(c.env, db, conversation.id));

    return c.body(null, 204);
  })
  .post("/:id/restore", async (c) => {
    const viewer = requireActive(c);
    const db = c.get("db");
    const id = c.req.param("id");

    await restoreConversation(db, viewer, id);

    inBackground(c, announceVisibility(c.env, db, id));

    return c.body(null, 204);
  });
