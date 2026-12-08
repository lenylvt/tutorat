import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { z } from "zod";
import { pendingId } from "@/web/lib/pending-id";

import type { createRequestSchema } from "@/shared/requests";
import { libraryQuery } from "@/web/features/files";
import { useSchool } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError, toastSuccess } from "@/web/lib/toast-error";

import { myRequestsQuery } from "../request-queries";
import type { MyRequest } from "../request-queries";

export type NewRequest = z.infer<typeof createRequestSchema>;

/** Sends a request; it shows in "Mes demandes" before the server answers. */
export function useCreateRequest() {
  const queryClient = useQueryClient();
  const school = useSchool();

  const create = useMutation({
    mutationFn: async (request: NewRequest) => call(api.api.requests.$post({ json: request })),
    onMutate: async (request) => {
      await queryClient.cancelQueries(myRequestsQuery);

      const previous = queryClient.getQueryData(myRequestsQuery.queryKey);
      const chapter = school.chapters.find((candidate) => candidate.id === request.chapterId);
      const now = new Date().toISOString();
      const temporaryId = pendingId();
      const library = queryClient.getQueryData(libraryQuery.queryKey) ?? [];

      const optimistic: MyRequest = {
        id: temporaryId,
        studentId: "",
        chapterId: request.chapterId,
        kind: request.kind,
        conversationId: null,
        message: request.message === "" ? null : request.message,
        targetTutorId: request.targetTutorId,
        exclusiveUntil: null,
        status: "open",
        lessonId: null,
        createdAt: now,
        broadcastAt: null,
        alertedAt: null,
        chapterTitle: chapter?.title ?? "",
        subjectName:
          school.subjects.find((subject) => subject.id === chapter?.subjectId)?.name ?? "",
        targetTutorName: null,
        slots: request.slots.map((slot) => ({
          id: `${temporaryId}-${slot.date}-${slot.periodNumber}`,
          requestId: temporaryId,
          ...slot,
        })),
        files: library
          .filter((file) => request.fileIds?.includes(file.id) === true)
          .map(({ id, name, contentType, size }) => ({
            id,
            name,
            contentType,
            size,
            ownerId: "",
            targetId: temporaryId,
          })),
      };

      queryClient.setQueryData(myRequestsQuery.queryKey, (current) => [
        optimistic,
        ...(current ?? []),
      ]);

      return { previous };
    },
    onSuccess: (_created, request) => {
      toastSuccess(
        request.kind === "chat" ? "Question envoyée" : "Demande envoyée",
        request.kind === "chat"
          ? "Les tuteurs du chapitre sont prévenus. La réponse arrivera dans Messages."
          : request.targetTutorId
            ? "Le tuteur choisi est prévenu. Vous serez averti dès qu’il accepte."
            : "Les tuteurs libres sont prévenus. Vous serez averti dès que l’un d’eux accepte.",
      );
    },
    onError: (error, request, context) => {
      queryClient.setQueryData(myRequestsQuery.queryKey, context?.previous);

      toastError(error, () => create.mutate(request));
    },
    onSettled: async () => queryClient.invalidateQueries({ queryKey: ["requests"] }),
  });

  return create;
}
