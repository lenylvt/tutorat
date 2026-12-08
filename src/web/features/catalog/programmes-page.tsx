import { useQuery } from "@tanstack/react-query";
import { BookOpenIcon, PlusIcon } from "lucide-react";

import { LEVEL_LABELS } from "@/shared/levels";
import { canAdminister } from "@/shared/roles";
import { useViewer } from "@/web/features/session";
import { Page } from "@/web/lib/screen/page";
import { PageTabs } from "@/web/lib/screen/page-tabs";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Button } from "@/web/lib/ui/button";

import { useSubjectMutations } from "./catalog-mutations";
import { catalogQuery } from "./catalog-queries";
import { ProgrammeLevelView } from "./programme-level-view";
import type { ProgrammeLevel, ProgrammesSearch, ProgrammesTab } from "./programmes-search";
import { SubjectDialog } from "./subject-dialog";
import { SubjectsSection } from "./subjects-section";

const LEVEL_TABS = ["2nde", "1re", "tle"] as const satisfies ReadonlyArray<ProgrammeLevel>;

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
  const programme = catalog.data;

  const tabs: ReadonlyArray<{ value: ProgrammesTab; label: string; count?: number }> = [
    ...LEVEL_TABS.map((value) => ({
      value,
      label: LEVEL_LABELS[value],
      count: programme?.chapters.filter((chapter) => chapter.level === value).length,
    })),
    { value: "matieres", label: "Matières", count: programme?.subjects.length },
  ];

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
      {programme && (
        <>
          <PageTabs
            // The subject follows across levels; the search does not, titles differ by level.
            onChange={(onglet) => onSearchChange({ onglet, matiere: search.matiere })}
            tabs={tabs}
            value={tab}
          />
          {programme.subjects.length === 0 ? (
            <EmptyState
              description="Ajoutez la première matière pour commencer le programme."
              icon={BookOpenIcon}
              title="Pas encore de matière"
            />
          ) : tab === "matieres" ? (
            <SubjectsSection
              canEdit={canEdit}
              chapters={programme.chapters}
              onOpen={(matiere) => onSearchChange({ matiere })}
              subjects={programme.subjects}
            />
          ) : (
            <ProgrammeLevelView
              canEdit={canEdit}
              catalog={programme}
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
