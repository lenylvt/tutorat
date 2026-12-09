import { z } from "zod";

import { LEVELS, ROLES, TRACKS, TUTOR_STATUSES } from "../db/column-values";
import { isoDateSchema } from "../calendar/iso-date";

export const personUpdateSchema = z.object({
  name: z.string().trim().min(2, "Au moins 2 caractères.").max(80),
  // Where the sign-in code goes: changing it moves the account to the new address.
  email: z.string().trim().toLowerCase().pipe(z.email("Adresse e-mail invalide.")),
  level: z.enum(LEVELS).nullable(),
  track: z.enum(TRACKS).nullable(),
  classId: z.string().min(1).nullable(),
  tutorStatus: z.enum(TUTOR_STATUSES),
  maxStudents: z.number().int().min(1).max(12),
  roles: z.array(z.enum(ROLES)),
});

/** Without an end date it lasts until the team lifts it. */
export const suspensionSchema = z.object({
  endsOn: isoDateSchema.nullable(),
  internalReason: z.string().trim().min(3, "Notez la raison pour l’équipe.").max(1000),
  messageToUser: z.string().trim().min(3, "Écrivez le message que la personne verra.").max(1000),
});

export const bulkActionSchema = z.object({
  userIds: z.array(z.string().min(1)).min(1).max(1000),
  action: z.discriminatedUnion("type", [
    z.object({ type: z.literal("setClass"), classId: z.string().min(1) }),
    z.object({ type: z.literal("addRole"), role: z.enum(ROLES) }),
    z.object({ type: z.literal("removeRole"), role: z.enum(ROLES) }),
    z.object({ type: z.literal("setTutorStatus"), tutorStatus: z.enum(TUTOR_STATUSES) }),
    z.object({ type: z.literal("suspend"), suspension: suspensionSchema }),
    z.object({ type: z.literal("unsuspend") }),
    z.object({
      type: z.literal("notify"),
      title: z.string().trim().min(1).max(120),
      body: z.string().trim().min(1).max(1000),
    }),
  ]),
});
