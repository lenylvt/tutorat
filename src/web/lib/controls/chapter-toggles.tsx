import { formatCount } from "@/web/lib/format";
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/web/lib/ui/accordion";

import { ChoiceToggle, ToggleRow, ToggleRows } from "./toggle-rows";

export type ChapterRow = {
  key: string;
  /** A level or a subject: what the row's chapters share. */
  title: string;
  chapters: ReadonlyArray<{ id: string; title: string }>;
};

type ChapterTogglesProps = {
  rows: ReadonlyArray<ChapterRow>;
  selected: ReadonlyArray<string>;
  onChange: (chapterIds: Array<string>) => void;
  /** One chapter only: a tap replaces the choice. */
  isSingle?: boolean;
  /** A first toggle in each row that picks or drops the whole row. */
  hasWholeRow?: boolean;
  /** Rows fold away, title and count showing: for long lists (every subject of a level). */
  isCollapsible?: boolean;
};

// Chapter titles run long: the toggle stays inside the row's width and grows to more lines
// instead of running past the edge of a phone. The toggle's fixed heights must all give way.
const WRAPPING =
  "h-auto min-h-9 max-w-full shrink justify-start whitespace-normal py-1.5 text-start break-words sm:h-auto sm:min-h-8";

/**
 * Chapters as toggles in rows, the look of the slot picker: the one chapter selector of the app,
 * for one chapter or many, rows open or folding. Rows without chapters are left out.
 */
export function ChapterToggles({
  rows,
  selected,
  onChange,
  isSingle = false,
  hasWholeRow = false,
  isCollapsible = false,
}: ChapterTogglesProps) {
  const shown = rows.filter((row) => row.chapters.length > 0);

  function set(ids: ReadonlyArray<string>, isOn: boolean) {
    if (isSingle) {
      onChange(isOn ? [...ids] : []);

      return;
    }

    const kept = selected.filter((id) => !ids.includes(id));

    onChange(isOn ? [...kept, ...ids] : kept);
  }

  if (shown.length === 0) {
    return null;
  }

  function countOf(row: ChapterRow) {
    const ids = row.chapters.map((chapter) => chapter.id);
    const chosen = ids.filter((id) => selected.includes(id)).length;

    return !isSingle && chosen > 0 ? `${formatCount(chosen)} / ${formatCount(ids.length)}` : null;
  }

  function togglesOf(row: ChapterRow) {
    const ids = row.chapters.map((chapter) => chapter.id);
    const isWhole = ids.every((id) => selected.includes(id));

    return (
      <>
        {hasWholeRow && !isSingle && ids.length > 1 && (
          <ChoiceToggle
            className={WRAPPING}
            onPressedChange={(isOn) => set(ids, isOn)}
            pressed={isWhole}
          >
            Tout le programme
          </ChoiceToggle>
        )}
        {row.chapters.map((chapter) => (
          <ChoiceToggle
            className={WRAPPING}
            key={chapter.id}
            onPressedChange={(isOn) => set([chapter.id], isOn)}
            pressed={selected.includes(chapter.id)}
          >
            {chapter.title}
          </ChoiceToggle>
        ))}
      </>
    );
  }

  if (isCollapsible) {
    return (
      <Accordion className="rounded-xl border" multiple>
        {shown.map((row) => {
          const count = countOf(row);

          return (
            <AccordionItem className="px-4" key={row.key} value={row.key}>
              <AccordionTrigger>
                <span className="flex flex-1 items-center justify-between gap-3 pe-2">
                  {row.title}
                  {count && (
                    <span className="font-normal text-muted-foreground text-sm tabular-nums">
                      {count}
                    </span>
                  )}
                </span>
              </AccordionTrigger>
              <AccordionPanel>
                <div className="flex flex-wrap gap-2 pb-3">{togglesOf(row)}</div>
              </AccordionPanel>
            </AccordionItem>
          );
        })}
      </Accordion>
    );
  }

  return (
    <ToggleRows>
      {shown.map((row) => (
        <ToggleRow aside={countOf(row) ?? undefined} key={row.key} title={row.title}>
          {togglesOf(row)}
        </ToggleRow>
      ))}
    </ToggleRows>
  );
}
