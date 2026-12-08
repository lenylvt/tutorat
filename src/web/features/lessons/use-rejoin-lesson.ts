import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useViewer } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError } from "@/web/lib/toast-error";

import { lessonQuery } from "./lesson-queries";

/** "Finalement je viens": the student's seat is theirs again at once. */
export function useRejoinLesson(lessonId: string) {
  const queryClient = useQueryClient();
  const viewer = useViewer();
  const query = lessonQuery(lessonId);

  const rejoin = useMutation({
    mutationFn: async () => call(api.api.lessons[":id"].rejoin.$post({ param: { id: lessonId } })),
    onMutate: async () => {
      await queryClient.cancelQueries(query);

      const previous = queryClient.getQueryData(query.queryKey);

      queryClient.setQueryData(query.queryKey, (lesson) =>
        lesson
          ? {
              ...lesson,
              students: lesson.students.map((student) =>
                student.id === viewer.id ? { ...student, isCancelled: false } : student,
              ),
            }
          : lesson,
      );

      return { previous };
    },
    onError: (error, _input, context) => {
      queryClient.setQueryData(query.queryKey, context?.previous);

      toastError(error, () => rejoin.mutate());
    },
    onSettled: async () => queryClient.invalidateQueries({ queryKey: ["lessons"] }),
  });

  return rejoin;
}
