import { ChoiceCombobox } from "@/web/lib/controls/choice-combobox";
import { FILTER_SELECT_CLASS } from "@/web/lib/controls/filter-select-class";
import { SearchInput } from "@/web/lib/controls/search-input";
import { matchesText } from "@/web/lib/matches-text";

import type { Catalog } from "./catalog-queries";
import { ChaptersSection } from "./chapters-section";
import type { ProgrammeLevel, ProgrammesSearch } from "./programmes-search";
import { SubjectsWithoutChapters } from "./subjects-without-chapters";

const ALL = "all";

type ProgrammeLevelViewProps = {
  catalog: Catalog;
  level: ProgrammeLevel;
  search: ProgrammesSearch;
  canEdit: boolean;
  onSearchChange: (search: ProgrammesSearch) => void;
};

/** One level of the programme: a search and a subject filter, then each subject's chapters. */
export function ProgrammeLevelView({
  catalog,
  level,
  search,
  canEdit,
  onSearchChange,
}: ProgrammeLevelViewProps) {
  const text = search.q ?? "";

  const subjects = catalog.subjects.filter(
    (subject) => !search.matiere || subject.id === search.matiere,
  );

  const chaptersOf = (subjectId: string) =>
    catalog.chapters.filter(
      (chapter) =>
        chapter.subjectId === subjectId &&
        chapter.level === level &&
        matchesText(text, chapter.title),
    );

  // A chosen subject always shows, even empty, so its first chapter can be added.
  const withChapters = subjects.filter(
    (subject) => subject.id === search.matiere || chaptersOf(subject.id).length > 0,
  );

  const withoutChapters = subjects.filter(
    (subject) => subject.active && !withChapters.includes(subject),
  );

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          className="w-full sm:w-72"
          label="Titre du chapitre"
          onChange={(q) => onSearchChange({ ...search, q: q === "" ? undefined : q })}
          value={text}
        />
        <ChoiceCombobox
          ariaLabel="Matière"
          className={FILTER_SELECT_CLASS}
          onChange={(matiere) =>
            onSearchChange({ ...search, matiere: matiere === ALL ? undefined : matiere })
          }
          options={[
            { value: ALL, label: "Toutes les matières" },
            ...catalog.subjects.map((subject) => ({ value: subject.id, label: subject.name })),
          ]}
          placeholder="Matière"
          value={search.matiere ?? ALL}
        />
      </div>
      {withChapters.length === 0 && text !== "" && (
        <p className="text-muted-foreground">Aucun chapitre ne correspond.</p>
      )}
      {withChapters.map((subject) => (
        <ChaptersSection
          canEdit={canEdit}
          canReorder={text === ""}
          chapters={chaptersOf(subject.id)}
          key={subject.id}
          level={level}
          subject={subject}
        />
      ))}
      {text === "" && withoutChapters.length > 0 && (
        <SubjectsWithoutChapters
          canEdit={canEdit}
          level={level}
          onOpen={(matiere) => onSearchChange({ onglet: level, matiere })}
          subjects={withoutChapters}
        />
      )}
    </>
  );
}
