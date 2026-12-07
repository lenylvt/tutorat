import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useViewer } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { toastError } from "@/web/lib/toast-error";

import { lessonQuery } from "./lesson-queries";

/** Cancels the whole lesson (tutor, team) or the viewer's own seat (student), shown at once. */
export function useCancelLesson(lessonId: string) {
  const queryClient = useQueryClient();
  const viewer = useViewer();
  const query = lessonQuery(lessonId);

  const cancel = useMutation({
    mutationFn: async (note: string) =>
      call(api.api.lessons[":id"].cancel.$post({ param: { id: lessonId }, json: { note } })),
    onMutate: async () => {
      await queryClient.cancelQueries(query);

      const previous = queryClient.getQueryData(query.queryKey);

      queryClient.setQueryData(query.queryKey, (lesson) => {
        if (!lesson) {
          return lesson;
        }

        return lesson.myRole === "student"
          ? {
              ...lesson,
              students: lesson.students.map((student) =>
                student.id === viewer.id ? { ...student, isCancelled: true } : student,
              ),
            }
          : { ...lesson, status: "cancelled" as const };
      });

      return { previous };
    },
    onError: (error, note, context) => {
      queryClient.setQueryData(query.queryKey, context?.previous);

      toastError(error, () => cancel.mutate(note));
    },
    onSettled: async () => queryClient.invalidateQueries({ queryKey: ["lessons"] }),
  });

  return cancel;
}
