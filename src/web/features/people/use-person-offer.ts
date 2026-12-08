import type { z } from "zod";

import type { availabilitySlotSchema } from "@/shared/tutor";
import { useSchool } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastSuccess } from "@/web/lib/toast-error";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";

import { personQuery } from "./people-queries";

type AvailabilitySlot = z.infer<typeof availabilitySlotSchema>;

/** The team replaces the chapters a tutor masters; the file shows them at once. */
export function useSavePersonChapters(personId: string) {
  const school = useSchool();

  return useOptimisticMutation({
    queryKey: personQuery(personId).queryKey,
    mutationFn: async (chapterIds: Array<string>) =>
      call(
        api.api.team.people[":id"].chapters.$put({ param: { id: personId }, json: { chapterIds } }),
      ),
    apply: (file, chapterIds) => ({
      ...file,
      chapters: chapterIds.flatMap((id) => {
        const chapter = school.chapters.find((candidate) => candidate.id === id);
        const subject = school.subjects.find((candidate) => candidate.id === chapter?.subjectId);

        return chapter && subject
          ? [{ id, title: chapter.title, level: chapter.level, subjectName: subject.name }]
          : [];
      }),
    }),
    invalidate: [["team"]],
    onSuccess: () => toastSuccess("Chapitres enregistrés"),
  });
}

/** The team replaces a tutor's weekly free periods; the file shows them at once. */
export function useSavePersonAvailability(personId: string) {
  return useOptimisticMutation({
    queryKey: personQuery(personId).queryKey,
    mutationFn: async (slots: Array<AvailabilitySlot>) =>
      call(
        api.api.team.people[":id"].availabilities.$put({
          param: { id: personId },
          json: { slots },
        }),
      ),
    apply: (file, slots) => ({
      ...file,
      availabilities: slots.map((slot) => ({ tutorId: personId, ...slot })),
    }),
    invalidate: [["team", "people", personId]],
    onSuccess: () => toastSuccess("Dispos enregistrées"),
  });
}
