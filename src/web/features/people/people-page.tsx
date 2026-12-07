import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { ROLES } from "@/shared/db/schema";
import { LEVEL_LABELS } from "@/shared/levels";
import { ROLE_LABELS } from "@/shared/roles";
import { useSchool } from "@/web/features/session";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { formatAgo } from "@/web/lib/format";
import { matchesText } from "@/web/lib/matches-text";
import { Page } from "@/web/lib/screen/page";
import { SearchInput } from "@/web/lib/controls/search-input";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";
import { Checkbox } from "@/web/lib/ui/checkbox";
import { VirtualRows } from "@/web/lib/screen/virtual-rows";

import { BulkActions } from "./bulk-actions";
import type { PeopleFilters } from "./people-filters";
import { peopleQuery } from "./people-queries";
import type { Person } from "./people-queries";

const ALL = "all";

function matches(person: Person, filters: PeopleFilters) {
  return (
    matchesText(filters.q ?? "", person.name, person.identifiant, person.classCode) &&
    (!filters.role || person.roles.includes(filters.role)) &&
    (!filters.level || person.level === filters.level) &&
    (!filters.classId || person.classId === filters.classId) &&
    (!filters.subjectId || person.subjectIds.includes(filters.subjectId)) &&
    (!filters.status ||
      (filters.status === "suspended"
        ? person.suspension !== null
        : person.tutorStatus === "pending"))
  );
}

type PeoplePageProps = {
  filters: PeopleFilters;
  onFiltersChange: (filters: PeopleFilters) => void;
};

/** Everyone, filterable by role, level, class, subject and status, with actions on a selection. */
export function PeoplePage({ filters, onFiltersChange }: PeoplePageProps) {
  const school = useSchool();
  const people = useQuery(peopleQuery);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());

  const shown = useMemo(
    () => people.data?.filter((person) => matches(person, filters)) ?? [],
    [people.data, filters],
  );

  const isAllSelected = shown.length > 0 && shown.every((person) => selected.has(person.id));

  function set(change: Partial<PeopleFilters>) {
    onFiltersChange({ ...filters, ...change });
  }

  function toggle(id: string, isOn: boolean) {
    const next = new Set(selected);

    if (isOn) {
      next.add(id);
    } else {
      next.delete(id);
    }

    setSelected(next);
  }

  return (
    <Page
      actions={
        selected.size > 0 ? (
          <BulkActions onDone={() => setSelected(new Set())} userIds={[...selected]} />
        ) : undefined
      }
      title="Personnes"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <SearchInput
          label="Nom, identifiant, classe"
          onChange={(q) => set({ q: q === "" ? undefined : q })}
          value={filters.q ?? ""}
        />
        <ChoiceSelect
          ariaLabel="Rôle"
          onChange={(role) => set({ role: role === ALL ? undefined : role })}
          options={[
            { value: ALL, label: "Tous les rôles" },
            ...ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] })),
          ]}
          placeholder="Tous les rôles"
          value={filters.role ?? ALL}
        />
        <ChoiceSelect
          ariaLabel="Niveau"
          onChange={(level) => set({ level: level === ALL ? undefined : level })}
          options={[
            { value: ALL, label: "Tous les niveaux" },
            ...(["2nde", "1re", "tle", "alumni"] as const).map((level) => ({
              value: level,
              label: LEVEL_LABELS[level],
            })),
          ]}
          placeholder="Tous les niveaux"
          value={filters.level ?? ALL}
        />
        <ChoiceSelect
          ariaLabel="Classe"
          onChange={(classId) => set({ classId: classId === ALL ? undefined : classId })}
          options={[
            { value: ALL, label: "Toutes les classes" },
            ...school.classes.map((schoolClass) => ({
              value: schoolClass.id,
              label: schoolClass.name,
            })),
          ]}
          placeholder="Toutes les classes"
          value={filters.classId ?? ALL}
        />
        <ChoiceSelect
          ariaLabel="Matière"
          onChange={(subjectId) => set({ subjectId: subjectId === ALL ? undefined : subjectId })}
          options={[
            { value: ALL, label: "Toutes les matières" },
            ...school.subjects.map((subject) => ({ value: subject.id, label: subject.name })),
          ]}
          placeholder="Toutes les matières"
          value={filters.subjectId ?? ALL}
        />
        <ChoiceSelect
          ariaLabel="Statut"
          onChange={(status) => set({ status: status === ALL ? undefined : status })}
          options={[
            { value: ALL, label: "Tous les statuts" },
            { value: "pending", label: "Tuteurs à valider" },
            { value: "suspended", label: "Suspendus ou bloqués" },
          ]}
          placeholder="Tous les statuts"
          value={filters.status ?? ALL}
        />
      </div>
      {people.isPending && <LoadingRows count={8} />}
      {people.isError && <ErrorState error={people.error} onRetry={() => void people.refetch()} />}
      {people.data && (
        <Section
          action={
            <Button
              onClick={() =>
                setSelected(isAllSelected ? new Set() : new Set(shown.map((person) => person.id)))
              }
              size="sm"
              variant="ghost"
            >
              {isAllSelected ? "Tout désélectionner" : "Tout sélectionner"}
            </Button>
          }
          isFlush
          title={`${shown.length} personne${shown.length > 1 ? "s" : ""}`}
        >
          {shown.length === 0 && (
            <p className="px-4 py-3 text-muted-foreground">Personne ne correspond à ces filtres.</p>
          )}
          <VirtualRows
            className="divide-y"
            renderRow={(person) => (
              <div className="flex items-center gap-3 px-4 py-2.5">
                <Checkbox
                  aria-label={`Sélectionner ${person.name}`}
                  checked={selected.has(person.id)}
                  onCheckedChange={(isOn) => toggle(person.id, isOn)}
                />
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link
                    className="truncate font-medium hover:underline"
                    params={{ userId: person.id }}
                    to="/equipe/personnes/$userId"
                  >
                    {person.name}
                    {person.classCode && (
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        ({person.classCode})
                      </span>
                    )}
                  </Link>
                  <span className="truncate text-muted-foreground text-sm">
                    {person.identifiant}
                    {person.lastSeenAt && ` · vu ${formatAgo(person.lastSeenAt)}`}
                  </span>
                </div>
                <div className="hidden flex-wrap justify-end gap-1 sm:flex">
                  {person.roles.map((role) => (
                    <Badge key={role} variant="secondary">
                      {ROLE_LABELS[role]}
                    </Badge>
                  ))}
                  {person.tutorStatus === "pending" && <Badge variant="info">À valider</Badge>}
                  {person.suspension && (
                    <Badge variant="warning">
                      {person.suspension === "blocked" ? "Bloqué" : "Suspendu"}
                    </Badge>
                  )}
                </div>
              </div>
            )}
            rowKey={(person) => person.id}
            rows={shown}
          />
        </Section>
      )}
    </Page>
  );
}
