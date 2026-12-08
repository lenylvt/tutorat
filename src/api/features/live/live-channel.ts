import { DurableObject } from "cloudflare:workers";

import type { LiveEvent } from "../../../shared/live";

/**
 * One per person: holds their open tabs and installed apps, and tells them what changed
 * (a notification, a request taken, a lesson moved) so they re-read it at once instead of polling.
 * Hibernation keeps idle sockets open without billing the object.
 */
export class LiveChannel extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);

    // Apps ping every 25 s to keep proxies from cutting the socket; the runtime answers without
    // waking the object, which would otherwise be billed for each ping.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  override async fetch(request: Request) {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("WebSocket expected", { status: 426 });
    }

    const [client, server] = Object.values(new WebSocketPair());

    if (!client || !server) {
      return new Response("WebSocket pair failed", { status: 500 });
    }

    this.ctx.acceptWebSocket(server);

    return new Response(null, { status: 101, webSocket: client });
  }

  /** Ends every socket of this person: their sessions are gone, and their apps sign out. */
  disconnect() {
    const payload = JSON.stringify({ signedOut: true } satisfies LiveEvent);

    for (const socket of this.ctx.getWebSockets()) {
      try {
        socket.send(payload);

        socket.close(1000, "signed-out");
      } catch (error) {
        console.warn("Live socket close failed.", error);
      }
    }
  }

  /** Sends the event to every socket of this person; nobody connected means nothing to do. */
  publish(event: LiveEvent) {
    const payload = JSON.stringify(event);

    for (const socket of this.ctx.getWebSockets()) {
      try {
        socket.send(payload);
      } catch (error) {
        // A socket closing at this very moment must not stop the others.
        console.warn("Live socket send failed.", error);
      }
    }
  }
}
