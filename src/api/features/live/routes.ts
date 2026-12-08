import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import type { AppEnv } from "../../lib/app-env";
import { requireViewer } from "../../lib/viewer";
import { inEu } from "../../lib/in-eu";

export const liveRoutes = new Hono<AppEnv>().get("/", async (c) => {
  const viewer = requireViewer(c);

  if (c.req.header("Upgrade") !== "websocket") {
    throw new HTTPException(426, { message: "WebSocket attendu." });
  }

  return inEu(c.env.LIVE).getByName(viewer.id).fetch(c.req.raw);
});
