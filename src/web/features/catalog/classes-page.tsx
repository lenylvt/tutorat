import { useQuery } from "@tanstack/react-query";
import { PlusIcon } from "lucide-react";
import { useMemo } from "react";

import { LEVEL_LABELS } from "@/shared/levels";
import { canAdminister } from "@/shared/roles";
import { peopleQuery } from "@/web/features/people";
import { useSchool, useViewer } from "@/web/features/session";
import { SearchInput } from "@/web/lib/controls/search-input";
import { matchesText } from "@/web/lib/matches-text";
import { KeyFigures } from "@/web/lib/screen/key-figures";
import { Page } from "@/web/lib/screen/page";
import { PageTabs } from "@/web/lib/screen/page-tabs";
import { Button } from "@/web/lib/ui/button";

import { AllowlistSection } from "./allowlist-section";
import { ClassDialog } from "./class-dialog";
import { ClassesSection } from "./classes-section";
import type { ClassesSearch, ClassesTab } from "./classes-search";
import { useClassMutations } from "./school-mutations";

const LEVEL_TABS = ["2nde", "1re", "tle"] as const;

type ClassesPageProps = {
  search: ClassesSearch;
  onSearchChange: (search: ClassesSearch) => void;
};

/** The lycée's classes by level, with their pupils, and the list of addresses allowed to sign in. */
export function ClassesPage({ search, onSearchChange }: ClassesPageProps) {
  const school = useSchool();
  const canEdit = canAdminister(useViewer().roles);
  const people = useQuery(peopleQuery);
  const { create } = useClassMutations();
  const tab = search.onglet ?? "2nde";
  const level = tab === "acces" ? "2nde" : tab;

  const studentCounts = useMemo(() => {
    const counts = new Map<string, number>();

    for (const person of people.data ?? []) {
      // Every pupil counts: in terminale they are often tutors, not students.
      if (person.classId) {
        counts.set(person.classId, (counts.get(person.classId) ?? 0) + 1);
      }
    }

    return counts;
  }, [people.data]);

  const students =
    people.data?.filter((person) => person.level !== null && person.level !== "alumni") ?? [];

  const withoutClass = students.filter((person) => person.classId === null).length;

  const shown = school.classes.filter(
    (schoolClass) =>
      schoolClass.level === level &&
      matchesText(search.q ?? "", schoolClass.name, schoolClass.code),
  );

  const tabs: ReadonlyArray<{ value: ClassesTab; label: string; count?: number }> = [
    ...LEVEL_TABS.map((value) => ({
      value,
      label: LEVEL_LABELS[value],
      count: school.classes.filter((schoolClass) => schoolClass.level === value).length,
    })),
    { value: "acces", label: "Liste d’accès" },
  ];

  return (
    <Page
      actions={
        canEdit &&
        tab !== "acces" && (
          <ClassDialog
            initial={{ name: "", code: "", level, track: null, active: true }}
            onSave={(draft) => create.mutate(draft)}
            submitLabel="Ajouter la classe"
            title="Nouvelle classe"
            trigger={<Button />}
            triggerLabel={
              <>
                <PlusIcon aria-hidden="true" />
                Ajouter une classe
              </>
            }
          />
        )
      }
      description="Les classes que les élèves choisissent à l’inscription."
      title="Classes"
    >
      <KeyFigures
        figures={[
          {
            label: "Classes proposées",
            value: school.classes.filter((schoolClass) => schoolClass.active).length,
          },
          { label: "Élèves", value: students.length },
          { label: "Élèves sans classe", value: withoutClass },
          {
            label: "Classes masquées",
            value: school.classes.filter((schoolClass) => !schoolClass.active).length,
          },
        ]}
      />
      <PageTabs onChange={(onglet) => onSearchChange({ onglet })} tabs={tabs} value={tab} />
      {tab === "acces" ? (
        <AllowlistSection canEdit={canEdit} />
      ) : (
        <>
          <SearchInput
            className="w-full sm:w-72"
            label="Nom ou code de la classe"
            onChange={(q) => onSearchChange({ ...search, q: q === "" ? undefined : q })}
            value={search.q ?? ""}
          />
          <ClassesSection
            canEdit={canEdit}
            canReorder={!search.q}
            classes={shown}
            emptyMessage={
              search.q
                ? "Aucune classe ne correspond."
                : `Aucune classe de ${LEVEL_LABELS[level].toLowerCase()}. Ajoutez-en une pour que les élèves puissent s’inscrire.`
            }
            studentCounts={studentCounts}
          />
        </>
      )}
    </Page>
  );
}
