import { z } from "zod";

export const messageSchema = z
  .object({
    body: z.string().trim().max(4000),
    linkType: z.enum(["lesson", "chapter", "file"]).nullable(),
    linkId: z.string().min(1).nullable(),
    fileIds: z.array(z.string().min(1)).max(10),
    /** The message this one answers. */
    replyToId: z.string().min(1).nullable().optional(),
  })
  .refine(
    (message) => message.body !== "" || message.fileIds.length > 0 || message.linkId !== null,
    {
      message: "Le message est vide.",
      path: ["body"],
    },
  );

export const directChatSchema = z.object({ userId: z.string().min(1) });

export const chatRequestSchema = z.object({
  toId: z.string().min(1),
  message: z.string().trim().max(500),
});

export const chatRequestResponseSchema = z.object({ isAccepted: z.boolean() });

/**
 * What a conversation's WebSocket carries: a new message or reaction, to re-read the thread; a
 * member who just read it, so a direct chat's "Vu" follows; someone writing, relayed by the room
 * alone.
 */
export const roomEventSchema = z.union([
  z.object({ type: z.literal("message") }),
  z.object({ type: z.literal("reaction") }),
  z.object({ type: z.literal("read"), readerId: z.string() }),
  z.object({ type: z.literal("typing"), userId: z.string(), name: z.string() }),
]);

export type RoomEvent = z.infer<typeof roomEventSchema>;
