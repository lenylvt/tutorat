import { z } from "zod";

import { isoDateSchema } from "../calendar/iso-date";

const idSchema = z.string().min(1);

/** A lesson the team plans from scratch: no request, the people chosen by hand. */
export const teamLessonSchema = z.object({
  tutorId: z.string().min(1, "Choisissez un tuteur ou un prof."),
  studentIds: z.array(idSchema).min(1, "Choisissez au moins un élève.").max(40),
  chapterId: z.string().min(1, "Choisissez un chapitre."),
  date: isoDateSchema,
  periodNumber: z.number().int().min(1, "Choisissez une heure.").max(20),
  periodCount: z.number().int().min(1).max(2),
  roomId: idSchema.nullable(),
  // Posted in the lesson's chat, signed by the team member.
  message: z.string().trim().max(1000),
});

/** What the team changes on a planned lesson; anything left out stays. */
export const lessonEditSchema = z
  .object({
    tutorId: idSchema,
    chapterId: idSchema,
    date: isoDateSchema,
    periodNumber: z.number().int().min(1).max(20),
    periodCount: z.number().int().min(1).max(2),
    roomId: idSchema.nullable(),
  })
  .partial();

export const lessonStudentSchema = z.object({ studentId: idSchema });

/**
 * A booking the team is about to make, checked for the rules it gets past (dispos, seats, delay…):
 * each one comes back as a warning, never a refusal.
 */
export const bookingCheckSchema = z.object({
  tutorId: idSchema,
  studentIds: z.array(idSchema).max(40),
  date: isoDateSchema,
  periodNumber: z.number().int().min(1).max(20),
  periodCount: z.number().int().min(1).max(2),
  roomId: idSchema.nullable(),
  /** The lesson being changed or added to: its own seats count, its own room never clashes. */
  lessonId: idSchema.nullable(),
  /** The request being handed over: another tutor's exclusivity is a warning. */
  requestId: idSchema.nullable(),
});
