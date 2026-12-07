import { z } from "zod";

export const messageSchema = z
  .object({
    body: z.string().trim().max(4000),
    linkType: z.enum(["lesson", "chapter", "file"]).nullable(),
    linkId: z.string().min(1).nullable(),
    fileIds: z.array(z.string().min(1)).max(10),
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
