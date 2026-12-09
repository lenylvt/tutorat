import { z } from "zod";

export const groupTutorSchema = z.object({ tutorId: z.string().min(1) });

/** A student the team puts in a group directly, without an invitation to accept. */
export const groupMemberSchema = z.object({ studentId: z.string().min(1) });
