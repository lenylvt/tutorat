import { useMemo, useState } from "react";

import type { Level } from "@/shared/levels";
import { useSchool, useSession, useViewer } from "@/web/features/session";
import { ChapterToggles } from "@/web/lib/controls/chapter-toggles";
import { Segmented } from "@/web/lib/controls/segmented";

import { tutoredLevels } from "./tutored-levels";

type ChapterPickerProps = {
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
  /** The tutor's own level when the team edits someone else; the viewer's otherwise. */
  tutorLevel?: Level | null;
};

/** The chapters the tutor masters, one level at a time, one row per subject. */
export function ChapterPicker({ selected, onChange, tutorLevel }: ChapterPickerProps) {
  const school = useSchool();
  const viewer = useViewer();
  const { features } = useSession();
  const levels = tutoredLevels(tutorLevel === undefined ? viewer.level : tutorLevel, features);
  const [requestedLevel, setLevel] = useState<string>("2nde");
  // A level switched off while open (terminales closed again) falls back to the first one.
  const level = levels.find((option) => option.value === requestedLevel)?.value ?? "2nde";

  const subjects = useMemo(
    () =>
      school.subjects
        .filter((subject) => subject.active)
        .map((subject) => ({
          ...subject,
          chapters: school.chapters.filter(
            (chapter) =>
              chapter.subjectId === subject.id && chapter.level === level && chapter.active,
          ),
        }))
        .filter((subject) => subject.chapters.length > 0),
    [school, level],
  );

  return (
    <div className="flex flex-col gap-4">
      <Segmented label="Niveau" onChange={setLevel} options={levels} value={level} />
      <ChapterToggles
        hasWholeRow
        isCollapsible
        onChange={(chapterIds) => onChange(new Set(chapterIds))}
        rows={subjects.map((subject) => ({
          key: subject.id,
          title: subject.name,
          chapters: subject.chapters,
        }))}
        selected={[...selected]}
      />
    </div>
  );
}
