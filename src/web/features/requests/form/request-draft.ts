import { z } from "zod";

import { REQUEST_KINDS } from "@/shared/db/column-values";
import { slotSchema } from "@/shared/requests";

import type { NewRequest } from "./use-create-request";

const draftSchema = z.object({
  kind: z.enum(REQUEST_KINDS),
  chapterId: z.string(),
  message: z.string(),
  targetTutorId: z.string().nullable(),
  slots: z.array(slotSchema),
  // Drafts saved before files could be attached have none.
  fileIds: z.array(z.string()).default([]),
});

// Per tab and per person, like a message draft: on a shared school computer, the next student
// never finds someone else's request.
function draftKey(viewerId: string) {
  return `tutorat-request-draft-${viewerId}`;
}

/**
 * The request being written, as left before a reload. Slots already past are dropped, and a
 * chapter closed since takes its tutor and slots with it.
 */
export function loadRequestDraft(
  viewerId: string,
  today: string,
  openChapterIds: ReadonlySet<string>,
) {
  try {
    const draft = draftSchema.safeParse(
      JSON.parse(sessionStorage.getItem(draftKey(viewerId)) ?? ""),
    );

    if (!draft.success) {
      return null;
    }

    return openChapterIds.has(draft.data.chapterId)
      ? { ...draft.data, slots: draft.data.slots.filter((slot) => slot.date >= today) }
      : { ...draft.data, chapterId: "", targetTutorId: null, slots: [] };
  } catch {
    return null;
  }
}

export function saveRequestDraft(viewerId: string, draft: NewRequest) {
  sessionStorage.setItem(draftKey(viewerId), JSON.stringify(draft));
}

export function clearRequestDraft(viewerId: string) {
  sessionStorage.removeItem(draftKey(viewerId));
}
