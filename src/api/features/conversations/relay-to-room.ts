import type { RoomEvent } from "../../../shared/conversations";
import { inEu } from "../../lib/in-eu";

/** Hands an event to the conversation's room, which sends it on every open WebSocket. */
export async function relayToRoom(env: Env, conversationId: string, event: RoomEvent) {
  const room = inEu(env.CONVERSATIONS).getByName(conversationId);

  await room.fetch("https://conversation/broadcast", {
    method: "POST",
    body: JSON.stringify(event),
  });
}
