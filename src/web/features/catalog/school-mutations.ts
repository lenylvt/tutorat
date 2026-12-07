import type { z } from "zod";
import { pendingId } from "@/web/lib/pending-id";

import type { classSchema, languageSchema } from "@/shared/team/catalog";
import { schoolQuery } from "@/web/features/session";
import type { School } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { useOptimisticMutation } from "@/web/lib/use-optimistic-mutation";

export type ClassDraft = z.infer<typeof classSchema>;

export type LanguageDraft = z.infer<typeof languageSchema>;

const school = api.api.team.school;

function useSchoolMutation<Input, Output>(
  mutationFn: (input: Input) => Promise<Output>,
  apply: (current: School, input: Input) => School,
) {
  return useOptimisticMutation({
    queryKey: schoolQuery.queryKey,
    mutationFn,
    apply,
    invalidate: [schoolQuery.queryKey, ["team", "people"]],
  });
}

/** Classes: added, corrected, hidden and reordered from the CMS. */
export function useClassMutations() {
  const create = useSchoolMutation(
    async (draft: ClassDraft) => call(school.classes.$post({ json: draft })),
    (current, draft) => ({
      ...current,
      classes: [
        ...current.classes,
        { ...draft, id: pendingId(), position: current.classes.length },
      ],
    }),
  );

  const update = useSchoolMutation(
    async ({ id, ...draft }: ClassDraft & { id: string }) =>
      call(school.classes[":id"].$patch({ param: { id }, json: draft })),
    (current, { id, ...draft }) => ({
      ...current,
      classes: current.classes.map((row) => (row.id === id ? { ...row, ...draft } : row)),
    }),
  );

  const order = useSchoolMutation(
    async (ids: Array<string>) => call(school.classes.order.$put({ json: { ids } })),
    (current, ids) => ({
      ...current,
      classes: current.classes
        .map((row) => ({ ...row, position: ids.indexOf(row.id) }))
        .toSorted((left, right) => left.position - right.position),
    }),
  );

  const remove = useSchoolMutation(
    async (id: string) => call(school.classes[":id"].$delete({ param: { id } })),
    (current, id) => ({ ...current, classes: current.classes.filter((row) => row.id !== id) }),
  );

  return { create, update, order, remove };
}

/** Languages offered in the profile, for the language-specific help. */
export function useLanguageMutations() {
  const create = useSchoolMutation(
    async (draft: LanguageDraft) => call(school.languages.$post({ json: draft })),
    (current, draft) => ({
      ...current,
      languages: [
        ...current.languages,
        { ...draft, id: pendingId(), position: current.languages.length },
      ],
    }),
  );

  const update = useSchoolMutation(
    async ({ id, ...draft }: LanguageDraft & { id: string }) =>
      call(school.languages[":id"].$patch({ param: { id }, json: draft })),
    (current, { id, ...draft }) => ({
      ...current,
      languages: current.languages.map((row) => (row.id === id ? { ...row, ...draft } : row)),
    }),
  );

  const remove = useSchoolMutation(
    async (id: string) => call(school.languages[":id"].$delete({ param: { id } })),
    (current, id) => ({
      ...current,
      languages: current.languages.filter((row) => row.id !== id),
    }),
  );

  return { create, update, remove };
}
