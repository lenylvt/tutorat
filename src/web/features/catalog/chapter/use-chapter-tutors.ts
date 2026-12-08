import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";

import { chapterQuery } from "../catalog-queries";

type Tutor = { id: string; name: string };

/** Adds or takes away one tutor of a chapter; the list changes at the click. */
export function useChapterTutors(chapterId: string) {
  const chapters = api.api.team.catalog.chapters[":id"];

  const add = useOptimisticMutation({
    queryKey: chapterQuery(chapterId).queryKey,
    mutationFn: async (tutor: Tutor) =>
      call(chapters.tutors.$post({ param: { id: chapterId }, json: { tutorId: tutor.id } })),
    apply: (chapter, tutor) =>
      chapter.tutors.some((candidate) => candidate.id === tutor.id)
        ? chapter
        : { ...chapter, tutors: [...chapter.tutors, { ...tutor, tutorStatus: "active" as const }] },
    invalidate: [["team"]],
  });

  const remove = useOptimisticMutation({
    queryKey: chapterQuery(chapterId).queryKey,
    mutationFn: async (tutor: Tutor) =>
      call(chapters.tutors[":tutorId"].$delete({ param: { id: chapterId, tutorId: tutor.id } })),
    apply: (chapter, tutor) => ({
      ...chapter,
      tutors: chapter.tutors.filter((candidate) => candidate.id !== tutor.id),
    }),
    invalidate: [["team"]],
  });

  return { add, remove };
}
