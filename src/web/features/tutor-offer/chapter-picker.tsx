import { useMemo, useState } from "react";

import type { Level } from "@/shared/levels";
import { useSchool, useSession, useViewer } from "@/web/features/session";
import { formatCount } from "@/web/lib/format";
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/web/lib/ui/accordion";
import { Checkbox } from "@/web/lib/ui/checkbox";
import { Label } from "@/web/lib/ui/label";
import { Segmented } from "@/web/lib/controls/segmented";

import { tutoredLevels } from "./tutored-levels";

type ChapterPickerProps = {
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
  /** The tutor's own level when the team edits someone else; the viewer's otherwise. */
  tutorLevel?: Level | null;
};

/** Subjects, then the chapters the tutor masters, one level at a time. */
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

  function toggle(ids: Array<string>, isOn: boolean) {
    const next = new Set(selected);

    for (const id of ids) {
      if (isOn) {
        next.add(id);
      } else {
        next.delete(id);
      }
    }

    onChange(next);
  }

  return (
    <div className="flex flex-col gap-4">
      <Segmented label="Niveau" onChange={setLevel} options={levels} value={level} />
      <Accordion className="rounded-xl border" multiple>
        {subjects.map((subject) => {
          const chosen = subject.chapters.filter((chapter) => selected.has(chapter.id)).length;
          const allIds = subject.chapters.map((chapter) => chapter.id);

          return (
            <AccordionItem className="px-4" key={subject.id} value={subject.id}>
              <AccordionTrigger>
                <span className="flex flex-1 items-center justify-between gap-3 pe-2">
                  {subject.name}
                  {chosen > 0 && (
                    <span className="font-normal text-muted-foreground text-sm tabular-nums">
                      {formatCount(chosen)} / {formatCount(subject.chapters.length)}
                    </span>
                  )}
                </span>
              </AccordionTrigger>
              <AccordionPanel>
                <div className="flex flex-col gap-1 pb-2">
                  <Label className="flex min-h-10 items-center gap-3 font-medium">
                    <Checkbox
                      checked={chosen === allIds.length}
                      indeterminate={chosen > 0 && chosen < allIds.length}
                      onCheckedChange={(checked) => toggle(allIds, checked)}
                    />
                    Tout le programme
                  </Label>
                  {subject.chapters.map((chapter) => (
                    <Label
                      className="flex min-h-10 items-center gap-3 font-normal"
                      key={chapter.id}
                    >
                      <Checkbox
                        checked={selected.has(chapter.id)}
                        onCheckedChange={(checked) => toggle([chapter.id], checked)}
                      />
                      {chapter.title}
                    </Label>
                  ))}
                </div>
              </AccordionPanel>
            </AccordionItem>
          );
        })}
      </Accordion>
    </div>
  );
}
