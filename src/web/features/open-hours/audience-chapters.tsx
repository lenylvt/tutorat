import { LEVEL_LABELS } from "@/shared/levels";
import { OPEN_HOUR_LEVELS } from "@/shared/open-hours";
import type { OpenHourAudience } from "@/shared/open-hours";
import { useSchool } from "@/web/features/session";
import { ChapterToggles } from "@/web/lib/controls/chapter-toggles";

import { chapterFitsAudience } from "./chapter-fits-audience";

type AudienceChaptersProps = {
  subjectId: string;
  audience: OpenHourAudience;
  onChange: (chapterIds: Array<string>) => void;
};

/** The subject's open chapters for the students chosen, one row per level. */
export function AudienceChapters({ subjectId, audience, onChange }: AudienceChaptersProps) {
  const school = useSchool();
  const levels = audience.levels.length > 0 ? audience.levels : OPEN_HOUR_LEVELS;

  return (
    <ChapterToggles
      onChange={onChange}
      rows={levels.map((level) => ({
        key: level,
        title: LEVEL_LABELS[level],
        chapters: school.chapters.filter(
          (chapter) =>
            chapter.subjectId === subjectId &&
            chapter.level === level &&
            chapterFitsAudience(chapter, audience),
        ),
      }))}
      selected={audience.chapterIds}
    />
  );
}
