import { LEVEL_LABELS } from "@/shared/levels";
import { OPEN_HOUR_LEVELS } from "@/shared/open-hours";
import type { OpenHourAudience } from "@/shared/open-hours";
import { useSchool } from "@/web/features/session";
import { ChoiceToggle, ToggleRow, ToggleRows } from "@/web/lib/controls/toggle-rows";

import { chapterFitsAudience } from "./chapter-fits-audience";
import { toggled } from "./toggled";

type ChapterTogglesProps = {
  subjectId: string;
  audience: OpenHourAudience;
  onChange: (chapterIds: Array<string>) => void;
};

/** The subject's open chapters for the students chosen, one row per level. */
export function ChapterToggles({ subjectId, audience, onChange }: ChapterTogglesProps) {
  const school = useSchool();
  const levels = audience.levels.length > 0 ? audience.levels : OPEN_HOUR_LEVELS;

  const rows = levels
    .map((level) => ({
      level,
      chapters: school.chapters.filter(
        (chapter) =>
          chapter.subjectId === subjectId &&
          chapter.level === level &&
          chapterFitsAudience(chapter, audience),
      ),
    }))
    .filter((row) => row.chapters.length > 0);

  if (rows.length === 0) {
    return null;
  }

  return (
    <ToggleRows>
      {rows.map((row) => (
        <ToggleRow key={row.level} title={LEVEL_LABELS[row.level]}>
          {row.chapters.map((chapter) => (
            <ChoiceToggle
              className="h-auto min-h-9 whitespace-normal py-1.5 text-start sm:min-h-8"
              key={chapter.id}
              onPressedChange={(isOn) => onChange(toggled(audience.chapterIds, chapter.id, isOn))}
              pressed={audience.chapterIds.includes(chapter.id)}
            >
              {chapter.title}
            </ChoiceToggle>
          ))}
        </ToggleRow>
      ))}
    </ToggleRows>
  );
}
