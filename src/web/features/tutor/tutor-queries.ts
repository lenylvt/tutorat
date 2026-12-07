import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import type { z } from "zod";

import type { availabilitySlotSchema } from "@/shared/tutor";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError } from "@/web/lib/toast-error";

export type AvailabilitySlot = z.infer<typeof availabilitySlotSchema>;

export const tutorChaptersQuery = queryOptions({
  queryKey: ["tutor", "chapters"],
  queryFn: async () => call(api.api.tutor.chapters.$get()),
});

export const availabilityQuery = queryOptions({
  queryKey: ["tutor", "availabilities"],
  queryFn: async () => call(api.api.tutor.availabilities.$get()),
});

export function useSaveChapters() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (chapterIds: Array<string>) =>
      call(api.api.tutor.chapters.$put({ json: { chapterIds } })),
    onMutate: async (chapterIds) => {
      await queryClient.cancelQueries(tutorChaptersQuery);

      const previous = queryClient.getQueryData(tutorChaptersQuery.queryKey);

      queryClient.setQueryData(tutorChaptersQuery.queryKey, chapterIds);

      return { previous };
    },
    onError: (error, _chapterIds, context) => {
      queryClient.setQueryData(tutorChaptersQuery.queryKey, context?.previous);

      toastError(error);
    },
    onSettled: async () => queryClient.invalidateQueries(tutorChaptersQuery),
  });
}

export function useSaveAvailability() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (slots: Array<AvailabilitySlot>) =>
      call(api.api.tutor.availabilities.$put({ json: { slots } })),
    onMutate: async (slots) => {
      await queryClient.cancelQueries(availabilityQuery);

      const previous = queryClient.getQueryData(availabilityQuery.queryKey);

      queryClient.setQueryData(availabilityQuery.queryKey, (current) =>
        current ? { ...current, slots } : current,
      );

      return { previous };
    },
    onError: (error, _slots, context) => {
      queryClient.setQueryData(availabilityQuery.queryKey, context?.previous);

      toastError(error);
    },
    onSettled: async () => queryClient.invalidateQueries(availabilityQuery),
  });
}
