import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useViewer } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { formatCountOf } from "@/web/lib/format";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import { todayInParis } from "@/web/lib/today";

import { CancelDialog } from "./cancel-dialog";
import { myLessonsQuery } from "./lesson-queries";
import type { LessonCard } from "./lesson-queries";

function useCancelToday(lessonIds: ReadonlyArray<string>) {
  const queryClient = useQueryClient();
  const query = myLessonsQuery("upcoming");

  const cancel = useMutation({
    mutationFn: async (note: string) =>
      call(api.api.lessons["cancel-today"].$post({ json: { note } })),
    onMutate: async () => {
      await queryClient.cancelQueries(query);

      const previous = queryClient.getQueryData(query.queryKey);

      queryClient.setQueryData(query.queryKey, (lessons) =>
        lessons?.map((lesson) =>
          lessonIds.includes(lesson.id) ? { ...lesson, status: "cancelled" as const } : lesson,
        ),
      );

      return { previous };
    },
    onSuccess: ({ count }) =>
      toastSuccess(
        count === 0
          ? "Plus aucune séance à annuler aujourd’hui"
          : formatCountOf(count, "séance annulée", "séances annulées"),
        count === 0 ? undefined : "Les élèves sont prévenus.",
      ),
    onError: (error, note, context) => {
      queryClient.setQueryData(query.queryKey, context?.previous);

      toastError(error, () => cancel.mutate(note));
    },
    onSettled: async () => queryClient.invalidateQueries({ queryKey: ["lessons"] }),
  });

  return cancel;
}

/**
 * "Je ne peux pas assurer aujourd’hui": a tutor who falls ill cancels what is left of the day
 * in one go instead of lesson by lesson. Shown only while such lessons remain.
 */
export function CancelTodayButton({ lessons }: { lessons: ReadonlyArray<LessonCard> }) {
  const viewer = useViewer();
  const [openedAt] = useState(() => Date.now());
  const [today] = useState(todayInParis);

  const remaining = lessons.filter(
    (lesson) =>
      lesson.tutor.id === viewer.id &&
      lesson.date === today &&
      lesson.status === "scheduled" &&
      (lesson.endsAt === null || new Date(lesson.endsAt).getTime() > openedAt),
  );

  const cancel = useCancelToday(remaining.map((lesson) => lesson.id));
  const count = remaining.length;

  if (count === 0) {
    return null;
  }

  const counted = formatCountOf(count, "séance", "séances");

  return (
    <CancelDialog
      confirmLabel={count === 1 ? "Annuler la séance" : `Annuler les ${counted}`}
      description={`${count === 1 ? "La séance qu’il vous reste" : `Les ${counted} qu’il vous reste`} aujourd’hui ${count === 1 ? "sera annulée" : "seront annulées"} et les élèves prévenus. Leurs demandes repartent vers les autres tuteurs.`}
      onConfirm={(note) => cancel.mutate(note)}
      title="Annuler ce qu’il reste aujourd’hui ?"
      triggerLabel="Je ne peux pas assurer aujourd’hui"
    />
  );
}
