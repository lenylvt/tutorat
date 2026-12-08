import { TRACKS } from "@/shared/db/column-values";
import { LEVEL_LABELS, TRACK_LABELS, hasTrack } from "@/shared/levels";
import { OPEN_HOUR_LEVELS } from "@/shared/open-hours";
import type { OpenHourAudience } from "@/shared/open-hours";
import { useSchool } from "@/web/features/session";
import { Checkbox } from "@/web/lib/ui/checkbox";
import { Label } from "@/web/lib/ui/label";

type AudienceFieldsProps = {
  subjectId: string;
  value: OpenHourAudience;
  onChange: (next: OpenHourAudience) => void;
};

function toggled<Value>(list: ReadonlyArray<Value>, value: Value, isOn: boolean) {
  return isOn ? [...list, value] : list.filter((candidate) => candidate !== value);
}

const LIST_CLASS = "flex max-h-56 flex-col gap-1 overflow-y-auto rounded-xl border p-3";
const ROW_CLASS = "flex min-h-11 items-center gap-3 font-normal";

/** Who sees the session: each list narrows it, and an empty list lets every student in. */
export function AudienceFields({ subjectId, value, onChange }: AudienceFieldsProps) {
  const school = useSchool();
  const levels = value.levels.length > 0 ? value.levels : OPEN_HOUR_LEVELS;
  const hasTracks = levels.some((level) => hasTrack(level));

  const classes = school.classes.filter(
    (schoolClass) =>
      schoolClass.active &&
      levels.some((level) => level === schoolClass.level) &&
      (value.tracks.length === 0 ||
        schoolClass.track === null ||
        value.tracks.includes(schoolClass.track)),
  );

  const chapters = school.chapters.filter(
    (chapter) =>
      chapter.subjectId === subjectId &&
      chapter.active &&
      levels.some((level) => level === chapter.level),
  );

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">
        Laissez une liste vide pour ouvrir la séance à tous les élèves.
      </p>
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 font-medium">Niveaux</legend>
        <div className="flex flex-wrap gap-x-6">
          {OPEN_HOUR_LEVELS.map((level) => (
            <Label className={ROW_CLASS} key={level}>
              <Checkbox
                checked={value.levels.includes(level)}
                onCheckedChange={(isOn) =>
                  onChange({ ...value, levels: toggled(value.levels, level, isOn) })
                }
              />
              {LEVEL_LABELS[level]}
            </Label>
          ))}
        </div>
      </fieldset>
      {hasTracks && (
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 font-medium">Voies</legend>
          <div className="flex flex-wrap gap-x-6">
            {TRACKS.map((track) => (
              <Label className={ROW_CLASS} key={track}>
                <Checkbox
                  checked={value.tracks.includes(track)}
                  onCheckedChange={(isOn) =>
                    onChange({ ...value, tracks: toggled(value.tracks, track, isOn) })
                  }
                />
                {TRACK_LABELS[track]}
              </Label>
            ))}
          </div>
        </fieldset>
      )}
      {classes.length > 0 && (
        <fieldset className={LIST_CLASS}>
          <legend className="px-1 font-medium">Classes</legend>
          {classes.map((schoolClass) => (
            <Label className={ROW_CLASS} key={schoolClass.id}>
              <Checkbox
                checked={value.classIds.includes(schoolClass.id)}
                onCheckedChange={(isOn) =>
                  onChange({ ...value, classIds: toggled(value.classIds, schoolClass.id, isOn) })
                }
              />
              {schoolClass.name}
            </Label>
          ))}
        </fieldset>
      )}
      {chapters.length > 0 && (
        <fieldset className={LIST_CLASS}>
          <legend className="px-1 font-medium">Chapitres</legend>
          {chapters.map((chapter) => (
            <Label className={ROW_CLASS} key={chapter.id}>
              <Checkbox
                checked={value.chapterIds.includes(chapter.id)}
                onCheckedChange={(isOn) =>
                  onChange({ ...value, chapterIds: toggled(value.chapterIds, chapter.id, isOn) })
                }
              />
              <span>
                {chapter.title}{" "}
                <span className="text-muted-foreground">({LEVEL_LABELS[chapter.level]})</span>
              </span>
            </Label>
          ))}
        </fieldset>
      )}
    </div>
  );
}
