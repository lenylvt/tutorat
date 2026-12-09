import type { Level, Track } from "@/shared/levels";
import type { OpenHourAudience } from "@/shared/open-hours";

type Chapter = { active: boolean; level: Level; track: Track | null };

/** An open chapter that the levels and voies chosen study; nothing chosen lets every one in. */
export function chapterFitsAudience(
  chapter: Chapter,
  audience: Pick<OpenHourAudience, "levels" | "tracks">,
) {
  return (
    chapter.active &&
    (audience.levels.length === 0 || audience.levels.some((level) => level === chapter.level)) &&
    (audience.tracks.length === 0 ||
      chapter.track === null ||
      audience.tracks.includes(chapter.track))
  );
}
