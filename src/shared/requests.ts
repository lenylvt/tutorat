import { z } from "zod";

import { isoDateSchema } from "./calendar/iso-date";
import { REQUEST_KINDS } from "./db/column-values";

export const slotSchema = z.object({
  date: isoDateSchema,
  periodNumber: z.number().int().min(1).max(20),
});

export type RequestKind = (typeof REQUEST_KINDS)[number];

/**
 * A lesson needs slots and may carry a message; a chat question needs the question and no slot.
 * One object rather than a union, so the form keeps both answers while the student switches kind.
 */
export const createRequestSchema = z
  .object({
    kind: z.enum(REQUEST_KINDS),
    chapterId: z.string().min(1, "Choisissez un chapitre."),
    message: z.string().trim().max(1000),
    targetTutorId: z.string().min(1).nullable(),
    slots: z.array(slotSchema).max(20),
    // A photo of the exercise says in a glance what a message takes lines to. Optional: an app
    // still running the build from before files could be attached sends none.
    fileIds: z.array(z.string().min(1)).max(5, "5 fichiers au plus.").optional(),
  })
  .superRefine((request, context) => {
    if (request.kind === "lesson" && request.slots.length === 0) {
      context.addIssue({
        code: "custom",
        path: ["slots"],
        message: "Choisissez au moins un créneau.",
      });
    }

    if (request.kind === "chat" && request.message.length < 10) {
      context.addIssue({
        code: "custom",
        path: ["message"],
        message: "Écrivez votre question en une phrase au moins.",
      });
    }
  });

export const addSlotsSchema = z.object({ slots: z.array(slotSchema).min(1).max(20) });

export const acceptRequestsSchema = z.object({
  requestIds: z.array(z.string().min(1)).min(1).max(12),
  slot: slotSchema,
  periodCount: z.union([z.literal(1), z.literal(2)]),
  roomId: z.string().min(1).nullable(),
  lessonId: z.string().min(1).nullable(),
});

export const cancelSchema = z.object({ note: z.string().trim().max(500) });
