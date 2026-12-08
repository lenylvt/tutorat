import { ChevronRightIcon } from "@/web/lib/icons";

import { LEVEL_LABELS } from "@/shared/levels";
import { Section } from "@/web/lib/screen/section";

import type { Catalog } from "./catalog-queries";
import type { ProgrammeLevel } from "./programmes-search";

type SubjectsWithoutChaptersProps = {
  subjects: Array<Catalog["subjects"][number]>;
  level: ProgrammeLevel;
  canEdit: boolean;
  onOpen: (subjectId: string) => void;
};

/** Subjects with nothing at this level, kept short at the bottom: one tap opens one to fill it. */
export function SubjectsWithoutChapters({
  subjects,
  level,
  canEdit,
  onOpen,
}: SubjectsWithoutChaptersProps) {
  return (
    <Section
      description={
        canEdit
          ? "Ouvrez une matière pour lui ajouter son premier chapitre."
          : "Ces matières n’ont pas encore de chapitre à ce niveau."
      }
      isFlush
      title={`Sans chapitre en ${LEVEL_LABELS[level]}`}
    >
      {subjects.map((subject) => (
        <button
          className="flex min-h-11 items-center gap-3 px-4 py-2 text-left outline-none hover:bg-accent/50 focus-visible:bg-accent/50"
          key={subject.id}
          onClick={() => onOpen(subject.id)}
          type="button"
        >
          <span className="min-w-0 flex-1 truncate">{subject.name}</span>
          <ChevronRightIcon aria-hidden="true" className="size-4 text-muted-foreground" />
        </button>
      ))}
    </Section>
  );
}
