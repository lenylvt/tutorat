import { z } from "zod";

import { ACT_FOR_HEADER } from "@/shared/team/act-for";

const STORAGE_KEY = "tutorat-act-for";

const actForTargetSchema = z.object({ id: z.string().min(1), name: z.string() });

export type ActForTarget = z.infer<typeof actForTargetSchema>;

// Per tab, so another tab of the same team member stays on their own account.
function storage() {
  return typeof window === "undefined" ? null : window.sessionStorage;
}

/** The person the team member acts for in this tab, or null. */
export function readActForTarget() {
  const stored = storage()?.getItem(STORAGE_KEY);

  if (stored === null || stored === undefined) {
    return null;
  }

  try {
    const parsed = actForTargetSchema.safeParse(JSON.parse(stored));

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function writeActForTarget(target: ActForTarget | null) {
  if (target === null) {
    storage()?.removeItem(STORAGE_KEY);
  } else {
    storage()?.setItem(STORAGE_KEY, JSON.stringify(target));
  }
}

/** Headers every API call carries: while acting, the API runs as that person. */
export function actForHeaders() {
  const target = readActForTarget();
  const headers: Record<string, string> = target === null ? {} : { [ACT_FOR_HEADER]: target.id };

  return headers;
}
