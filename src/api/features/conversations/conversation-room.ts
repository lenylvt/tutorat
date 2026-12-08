import { DurableObject } from "cloudflare:workers";
import { z } from "zod";

import type { RoomEvent } from "../../../shared/conversations";

/** Who a socket belongs to, set by the API route; a reader who cannot write has none. */
const writerSchema = z.object({ id: z.string(), name: z.string() });

/** The header the API route fills, never the app: the room trusts it to say who writes. */
export const WRITER_HEADER = "X-Conversation-Writer";

/**
 * One per conversation: holds the open WebSockets and fans each new message out to them.
 * Messages are written to D1 by the API first; this object only relays them live, along with
 * who is writing. Hibernation keeps idle sockets open without billing the object.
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

      const writer = request.headers.get(WRITER_HEADER);

      // Kept on the socket itself, so it outlives the object's hibernation.
      server.serializeAttachment(writer ? decodeURIComponent(writer) : null);

      return new Response(null, { status: 101, webSocket: client });
    }

    this.broadcast(await request.text());

    return new Response(null, { status: 204 });
  }

  override webSocketMessage(socket: WebSocket, message: string | ArrayBuffer) {
    if (message !== "typing") {
      return;
    }

    const writer = parseWriter(socket.deserializeAttachment());

    if (writer) {
      this.broadcast(
        JSON.stringify({
          type: "typing",
          userId: writer.id,
          name: writer.name,
        } satisfies RoomEvent),
        socket,
      );
    }
  }

  private broadcast(payload: string, except?: WebSocket) {
    for (const socket of this.ctx.getWebSockets()) {
      if (socket === except) {
        continue;
      }

      try {
        socket.send(payload);
      } catch (error) {
        // A socket closing at this very moment must not keep the message from the others.
        console.warn("Conversation socket send failed.", error);
      }
    }
  }
}

function parseWriter(attachment: unknown) {
  if (typeof attachment !== "string") {
    return null;
  }

  try {
    const writer = writerSchema.safeParse(JSON.parse(attachment));

    return writer.success ? writer.data : null;
  } catch {
    return null;
  }
}
