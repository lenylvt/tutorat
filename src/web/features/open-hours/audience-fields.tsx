import { TRACKS } from "@/shared/db/column-values";
import { LEVEL_LABELS, TRACK_LABELS, hasTrack } from "@/shared/levels";
import { OPEN_HOUR_LEVELS } from "@/shared/open-hours";
import type { OpenHourAudience } from "@/shared/open-hours";
import { useSchool } from "@/web/features/session";
import { ChoiceToggle, ToggleRow, ToggleRows } from "@/web/lib/controls/toggle-rows";

import { toggled } from "./toggled";

type AudienceFieldsProps = {
  value: OpenHourAudience;
  onChange: (next: OpenHourAudience) => void;
};

/**
 * Levels, then voies, then classes, one row each: each narrows who sees the session, and a row
 * left empty lets everyone in. Voies show only for a level that has them, classes only for the
 * levels and voies kept, one row per level.
 */
export function AudienceFields({ value, onChange }: AudienceFieldsProps) {
  const school = useSchool();
  const levels = value.levels.length > 0 ? value.levels : OPEN_HOUR_LEVELS;
  const hasTracks = levels.some((level) => hasTrack(level));

  return (
    <ToggleRows>
      <ToggleRow title="Niveaux">
        {OPEN_HOUR_LEVELS.map((level) => (
          <ChoiceToggle
            key={level}
            onPressedChange={(isOn) =>
              onChange({ ...value, levels: toggled(value.levels, level, isOn) })
            }
            pressed={value.levels.includes(level)}
          >
            {LEVEL_LABELS[level]}
          </ChoiceToggle>
        ))}
      </ToggleRow>
      {hasTracks && (
        <ToggleRow title="Voies">
          {TRACKS.map((track) => (
            <ChoiceToggle
              key={track}
              onPressedChange={(isOn) =>
                onChange({ ...value, tracks: toggled(value.tracks, track, isOn) })
              }
              pressed={value.tracks.includes(track)}
            >
              {TRACK_LABELS[track]}
            </ChoiceToggle>
          ))}
        </ToggleRow>
      )}
      {levels.map((level) => {
        const classes = school.classes.filter(
          (schoolClass) =>
            schoolClass.active &&
            schoolClass.level === level &&
            (value.tracks.length === 0 ||
              schoolClass.track === null ||
              value.tracks.includes(schoolClass.track)),
        );

        if (classes.length === 0) {
          return null;
        }

        return (
          <ToggleRow key={level} title={`Classes · ${LEVEL_LABELS[level]}`}>
            {classes.map((schoolClass) => (
              <ChoiceToggle
                key={schoolClass.id}
                onPressedChange={(isOn) =>
                  onChange({
                    ...value,
                    classIds: toggled(value.classIds, schoolClass.id, isOn),
                  })
                }
                pressed={value.classIds.includes(schoolClass.id)}
              >
                {schoolClass.name}
              </ChoiceToggle>
            ))}
          </ToggleRow>
        );
      })}
    </ToggleRows>
  );
}
