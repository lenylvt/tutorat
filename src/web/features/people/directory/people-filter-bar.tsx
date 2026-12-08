import { LEVEL_LABELS, TRACK_LABELS, hasTrack } from "@/shared/levels";
import { useSchool } from "@/web/features/session";
import { ChoiceCombobox } from "@/web/lib/controls/choice-combobox";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { FILTER_SELECT_CLASS } from "@/web/lib/controls/filter-select-class";
import { SearchInput } from "@/web/lib/controls/search-input";
import { Button } from "@/web/lib/ui/button";

import type { PeopleFilters } from "./people-filters";
import { tabDefinition } from "./people-tabs";

const ALL = "all";

type PeopleFilterBarProps = {
  filters: PeopleFilters;
  onChange: (change: Partial<PeopleFilters>) => void;
};

/** Search plus the few filters the current tab needs. */
export function PeopleFilterBar({ filters, onChange }: PeopleFilterBarProps) {
  const school = useSchool();
  const shown = tabDefinition(filters.tab ?? "students").filters;
  const isTrackShown = shown.includes("track") && (!filters.level || hasTrack(filters.level));

  const hasFilter = Boolean(
    filters.q || filters.level || filters.track || filters.classId || filters.subjectId,
  );

  const classOptions = school.classes
    .filter(
      (schoolClass) =>
        (!filters.level || schoolClass.level === filters.level) &&
        (!filters.track || schoolClass.track === null || schoolClass.track === filters.track),
    )
    .map((schoolClass) => ({ value: schoolClass.id, label: schoolClass.name }));

  return (
    <div className="flex flex-wrap items-center gap-2">
      <SearchInput
        className="w-full sm:w-72"
        label="Nom, e-mail, classe"
        onChange={(q) => onChange({ q: q === "" ? undefined : q })}
        value={filters.q ?? ""}
      />
      {shown.includes("level") && (
        <ChoiceSelect
          ariaLabel="Niveau"
          className={FILTER_SELECT_CLASS}
          onChange={(level) =>
            onChange({
              level: level === ALL ? undefined : level,
              classId: undefined,
              track: level !== ALL && hasTrack(level) ? filters.track : undefined,
            })
          }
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
      )}
      {isTrackShown && (
        <ChoiceSelect
          ariaLabel="Voie"
          className={FILTER_SELECT_CLASS}
          onChange={(track) =>
            onChange({ track: track === ALL ? undefined : track, classId: undefined })
          }
          options={[
            { value: ALL, label: "Toutes les voies" },
            { value: "generale", label: `Voie ${TRACK_LABELS.generale.toLowerCase()}` },
            { value: "stmg", label: `Voie ${TRACK_LABELS.stmg.toLowerCase()}` },
          ]}
          placeholder="Toutes les voies"
          value={filters.track ?? ALL}
        />
      )}
      {shown.includes("classId") && (
        <ChoiceCombobox
          ariaLabel="Classe"
          className={FILTER_SELECT_CLASS}
          onChange={(classId) => onChange({ classId: classId === ALL ? undefined : classId })}
          options={[{ value: ALL, label: "Toutes les classes" }, ...classOptions]}
          placeholder="Toutes les classes"
          value={filters.classId ?? ALL}
        />
      )}
      {shown.includes("subjectId") && (
        <ChoiceCombobox
          ariaLabel="Matière"
          className={FILTER_SELECT_CLASS}
          onChange={(subjectId) =>
            onChange({ subjectId: subjectId === ALL ? undefined : subjectId })
          }
          options={[
            { value: ALL, label: "Toutes les matières" },
            ...school.subjects.map((subject) => ({ value: subject.id, label: subject.name })),
          ]}
          placeholder="Toutes les matières"
          value={filters.subjectId ?? ALL}
        />
      )}
      {hasFilter && (
        <Button
          onClick={() =>
            onChange({
              q: undefined,
              level: undefined,
              track: undefined,
              classId: undefined,
              subjectId: undefined,
            })
          }
          variant="ghost"
        >
          Effacer les filtres
        </Button>
      )}
    </div>
  );
}
