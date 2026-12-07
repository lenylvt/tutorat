import { useQuery } from "@tanstack/react-query";
import { BookOpenIcon } from "lucide-react";

import { canAdminister } from "@/shared/roles";
import { useViewer } from "@/web/features/session";
import { Page } from "@/web/lib/screen/page";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";

import { catalogQuery } from "./catalog-queries";
import { ChaptersSection } from "./chapters-section";
import type { ProgrammesSearch } from "./programmes-search";
import { SubjectsSection } from "./subjects-section";

type ProgrammesPageProps = {
  search: ProgrammesSearch;
  onSearchChange: (search: ProgrammesSearch) => void;
};

/** The CMS of the programme: subjects, then the chapters of each level, edited and reordered in place. */
export function ProgrammesPage({ search, onSearchChange }: ProgrammesPageProps) {
  const catalog = useQuery(catalogQuery);
  const canEdit = canAdminister(useViewer().roles);
  const subjects = catalog.data?.subjects ?? [];
  const subject = subjects.find((candidate) => candidate.id === search.subject) ?? subjects[0];
  const level = search.level ?? "2nde";

  return (
    <Page
      title="Programmes"
      description="Ce que les élèves choisissent quand ils demandent de l’aide."
    >
      {catalog.isPending && <LoadingRows count={6} />}
      {catalog.isError && (
        <ErrorState error={catalog.error} onRetry={() => void catalog.refetch()} />
      )}
      {catalog.data && (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <SubjectsSection
            canEdit={canEdit}
            onSelect={(id) => onSearchChange({ ...search, subject: id })}
            selectedId={subject?.id}
            subjects={subjects}
          />
          {subject ? (
            <ChaptersSection
              canEdit={canEdit}
              chapters={catalog.data.chapters}
              level={level}
              onLevelChange={(next) => onSearchChange({ ...search, level: next })}
              subject={subject}
            />
          ) : (
            <EmptyState
              description="Les chapitres apparaîtront ici dès qu’une matière existe."
              icon={BookOpenIcon}
              title="Pas encore de matière"
            />
          )}
        </div>
      )}
    </Page>
  );
}
