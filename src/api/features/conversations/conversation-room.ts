import { DurableObject } from "cloudflare:workers";

/**
 * One per conversation: holds the open WebSockets and fans each new message out to them.
 * Messages are written to D1 by the API first; this object only relays them live.
 * Hibernation keeps idle sockets open without billing the object.
 */
export class ConversationRoom extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);

    // Apps ping every 25 s to keep proxies from cutting the socket; the runtime answers without
    // waking the object, which would otherwise be billed for each ping.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  override async fetch(request: Request) {
    if (request.headers.get("Upgrade") === "websocket") {
      const [client, server] = Object.values(new WebSocketPair());

      if (!client || !server) {
        return new Response("WebSocket pair failed", { status: 500 });
      }

      this.ctx.acceptWebSocket(server);

      return new Response(null, { status: 101, webSocket: client });
    }

    const payload = await request.text();

    for (const socket of this.ctx.getWebSockets()) {
      try {
        socket.send(payload);
      } catch (error) {
        // A socket closing at this very moment must not keep the message from the others.
        console.warn("Conversation socket send failed.", error);
      }
    }

    return new Response(null, { status: 204 });
  }
}
