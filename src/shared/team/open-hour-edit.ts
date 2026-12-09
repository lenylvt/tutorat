import { z } from "zod";

import { openHourAudienceSchema } from "../open-hours";

/** Places, message and audience of one Open Hour; its time, room and teacher change as a lesson's. */
export const openHourEditSchema = z.object({
  capacity: z.number().int().min(1, "Au moins une place.").max(60),
  description: z.string().trim().max(300),
  audience: openHourAudienceSchema,
});
