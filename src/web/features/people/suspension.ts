import type { z } from "zod";

import type { suspensionSchema } from "@/shared/team/people";

export type Suspension = z.infer<typeof suspensionSchema>;

export const EMPTY_SUSPENSION: Suspension = {
  endsOn: null,
  internalReason: "",
  messageToUser: "",
};
