import { useQuery } from "@tanstack/react-query";
import { BookOpenIcon, PlusIcon } from "lucide-react";

import { LEVEL_LABELS } from "@/shared/levels";
import { canAdminister } from "@/shared/roles";
import { useViewer } from "@/web/features/session";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { SearchInput } from "@/web/lib/controls/search-input";
import { matchesText } from "@/web/lib/matches-text";
import { KeyFigures } from "@/web/lib/screen/key-figures";
import { Page } from "@/web/lib/screen/page";
import { PageTabs } from "@/web/lib/screen/page-tabs";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Button } from "@/web/lib/ui/button";

import { useSubjectMutations } from "./catalog-mutations";
import { catalogQuery } from "./catalog-queries";
import type { Catalog } from "./catalog-queries";
import { ChaptersSection } from "./chapters-section";
import type { ProgrammesSearch, ProgrammesTab } from "./programmes-search";
import { SubjectDialog } from "./subject-dialog";
import { SubjectsSection } from "./subjects-section";
import { SubjectsWithoutChapters } from "./subjects-without-chapters";

const LEVEL_TABS = ["2nde", "1re", "tle"] as const;
const ALL = "all";

type Level = (typeof LEVEL_TABS)[number];

type LevelViewProps = {
  catalog: Catalog;
  level: Level;
  search: ProgrammesSearch;
  canEdit: boolean;
  onSearchChange: (search: ProgrammesSearch) => void;
};

/** One level: a search and a subject filter, then each subject's chapters. */
function LevelView({ catalog, level, search, canEdit, onSearchChange }: LevelViewProps) {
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
        <ChoiceSelect
          ariaLabel="Matière"
          className="min-w-40 flex-1 sm:w-56 sm:flex-none"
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

type ProgrammesPageProps = {
  search: ProgrammesSearch;
  onSearchChange: (search: ProgrammesSearch) => void;
};

/** The programme: chapters by level and subject, then the subjects themselves. */
export function ProgrammesPage({ search, onSearchChange }: ProgrammesPageProps) {
  const catalog = useQuery(catalogQuery);
  const canEdit = canAdminister(useViewer().roles);
  const { create } = useSubjectMutations();
  const tab = search.onglet ?? "2nde";
  const data = catalog.data;

  const tabs: ReadonlyArray<{ value: ProgrammesTab; label: string; count?: number }> = [
    ...LEVEL_TABS.map((value) => ({
      value,
      label: LEVEL_LABELS[value],
      count: data?.chapters.filter((chapter) => chapter.level === value).length,
    })),
    { value: "matieres", label: "Matières", count: data?.subjects.length },
  ];

  const activeChapters = data?.chapters.filter((chapter) => chapter.active) ?? [];

  return (
    <Page
      actions={
        canEdit && (
          <SubjectDialog
            onSave={(draft) => create.mutate(draft)}
            submitLabel="Ajouter la matière"
            title="Nouvelle matière"
            trigger={<Button variant={tab === "matieres" ? "default" : "outline"} />}
            triggerLabel={
              <>
                <PlusIcon aria-hidden="true" />
                Ajouter une matière
              </>
            }
          />
        )
      }
      description="Ce que les élèves choisissent quand ils demandent de l’aide."
      title="Programmes"
    >
      {catalog.isPending && <LoadingRows count={6} />}
      {catalog.isError && (
        <ErrorState error={catalog.error} onRetry={() => void catalog.refetch()} />
      )}
      {data && (
        <>
          <KeyFigures
            figures={[
              {
                label: "Matières proposées",
                value: data.subjects.filter((subject) => subject.active).length,
              },
              { label: "Chapitres proposés", value: activeChapters.length },
              {
                label: "Chapitres sans tuteur",
                value: activeChapters.filter((chapter) => chapter.tutorCount === 0).length,
              },
              {
                label: "Demandes",
                value: data.chapters.reduce((total, chapter) => total + chapter.requestCount, 0),
              },
            ]}
          />
          <PageTabs onChange={(onglet) => onSearchChange({ onglet })} tabs={tabs} value={tab} />
          {data.subjects.length === 0 ? (
            <EmptyState
              description="Ajoutez la première matière pour commencer le programme."
              icon={BookOpenIcon}
              title="Pas encore de matière"
            />
          ) : tab === "matieres" ? (
            <SubjectsSection
              canEdit={canEdit}
              chapters={data.chapters}
              onOpen={(matiere) => onSearchChange({ matiere })}
              subjects={data.subjects}
            />
          ) : (
            <LevelView
              canEdit={canEdit}
              catalog={data}
              level={tab}
              onSearchChange={onSearchChange}
              search={search}
            />
          )}
        </>
      )}
    </Page>
  );
}
