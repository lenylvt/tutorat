import { z } from "zod";

export const ROOM_TABS = ["creneaux", "acces", "seances"] as const;

export type RoomTab = (typeof ROOM_TABS)[number];

/** The open tab of a room's file, in the URL so a link lands on it. */
export const roomSearchSchema = z.object({ onglet: z.enum(ROOM_TABS).optional() });
