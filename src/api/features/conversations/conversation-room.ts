import { DurableObject } from "cloudflare:workers";

/**
 * One per conversation: holds the open WebSockets and fans each new message out to them.
 * Messages are written to D1 by the API first; this object only relays them live.
 * Hibernation keeps idle sockets open without billing the object.
 */
export class ConversationRoom extends DurableObject<Env> {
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
      socket.send(payload);
    }

    return new Response(null, { status: 204 });
  }

  override webSocketMessage(socket: WebSocket, message: string | ArrayBuffer) {
    if (message === "ping") {
      socket.send("pong");
    }
  }

  override webSocketClose(socket: WebSocket, code: number) {
    socket.close(code, "closed");
  }
}
