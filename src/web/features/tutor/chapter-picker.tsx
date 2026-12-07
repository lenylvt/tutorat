import { useMemo, useState } from "react";

import { useSchool } from "@/web/features/session";
import { formatCount } from "@/web/lib/format";
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/web/lib/ui/accordion";
import { Checkbox } from "@/web/lib/ui/checkbox";
import { Label } from "@/web/lib/ui/label";
import { Segmented } from "@/web/lib/controls/segmented";

const LEVEL_TABS = [
  { value: "2nde", label: "Seconde" },
  { value: "1re", label: "Première" },
] as const;

type ChapterPickerProps = { selected: ReadonlySet<string>; onChange: (next: Set<string>) => void };

/** Subjects, then the chapters the tutor masters, one level at a time. */
export function ChapterPicker({ selected, onChange }: ChapterPickerProps) {
  const school = useSchool();
  const [level, setLevel] = useState<"2nde" | "1re">("2nde");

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
      <Segmented label="Niveau" onChange={setLevel} options={LEVEL_TABS} value={level} />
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
