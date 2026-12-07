import type { z } from "zod";
import { pendingId } from "@/web/lib/pending-id";

import type { chapterSchema, subjectSchema } from "@/shared/team/catalog";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

import { useCatalogMutation } from "./catalog-queries";

export type SubjectDraft = z.infer<typeof subjectSchema>;

export type ChapterDraft = z.infer<typeof chapterSchema>;

const catalog = api.api.team.catalog;

function reorder<Row extends { id: string; position: number }>(
  rows: Array<Row>,
  ids: Array<string>,
) {
  return rows.map((row) => {
    const position = ids.indexOf(row.id);

    return position === -1 ? row : { ...row, position };
  });
}

function byPosition<Row extends { position: number }>(rows: Array<Row>) {
  return rows.toSorted((left, right) => left.position - right.position);
}

/** Create, edit and reorder subjects: each change shows at once and rolls back if refused. */
export function useSubjectMutations() {
  const create = useCatalogMutation(
    async (draft: SubjectDraft) => call(catalog.subjects.$post({ json: draft })),
    (current, draft) => ({
      ...current,
      subjects: [
        ...current.subjects,
        { ...draft, id: pendingId(), position: current.subjects.length },
      ],
    }),
  );

  const update = useCatalogMutation(
    async ({ id, ...draft }: SubjectDraft & { id: string }) =>
      call(catalog.subjects[":id"].$patch({ param: { id }, json: draft })),
    (current, { id, ...draft }) => ({
      ...current,
      subjects: current.subjects.map((subject) =>
        subject.id === id ? { ...subject, ...draft } : subject,
      ),
    }),
  );

  const order = useCatalogMutation(
    async (ids: Array<string>) => call(catalog.subjects.order.$put({ json: { ids } })),
    (current, ids) => ({ ...current, subjects: byPosition(reorder(current.subjects, ids)) }),
  );

  const remove = useCatalogMutation(
    async (id: string) => call(catalog.subjects[":id"].$delete({ param: { id } })),
    (current, id) => ({
      subjects: current.subjects.filter((subject) => subject.id !== id),
      chapters: current.chapters.filter((chapter) => chapter.subjectId !== id),
    }),
  );

  return { create, update, order, remove };
}

/** Create, edit and reorder chapters, within one subject and level. */
export function useChapterMutations() {
  const create = useCatalogMutation(
    async (draft: ChapterDraft) => call(catalog.chapters.$post({ json: draft })),
    (current, draft) => ({
      ...current,
      chapters: [
        ...current.chapters,
        {
          ...draft,
          id: pendingId(),
          position: current.chapters.length,
          tutorCount: 0,
          requestCount: 0,
        },
      ],
    }),
  );

  const update = useCatalogMutation(
    async ({ id, ...draft }: ChapterDraft & { id: string }) =>
      call(catalog.chapters[":id"].$patch({ param: { id }, json: draft })),
    (current, { id, ...draft }) => ({
      ...current,
      chapters: current.chapters.map((chapter) =>
        chapter.id === id ? { ...chapter, ...draft } : chapter,
      ),
    }),
  );

  const order = useCatalogMutation(
    async (ids: Array<string>) => call(catalog.chapters.order.$put({ json: { ids } })),
    (current, ids) => ({ ...current, chapters: byPosition(reorder(current.chapters, ids)) }),
  );

  const remove = useCatalogMutation(
    async (id: string) => call(catalog.chapters[":id"].$delete({ param: { id } })),
    (current, id) => ({
      ...current,
      chapters: current.chapters.filter((chapter) => chapter.id !== id),
    }),
  );

  return { create, update, order, remove };
}
