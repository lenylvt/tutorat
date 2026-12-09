import { formatCount } from "@/web/lib/format";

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
};

// Chapter titles run long: the toggle grows to two lines instead of cutting them.
const WRAPPING = "h-auto min-h-9 whitespace-normal py-1.5 text-start sm:min-h-8";

/**
 * Chapters as toggles in rows, the look of the slot picker: the one chapter selector of the app,
 * for one chapter or many. Rows without chapters are left out.
 */
export function ChapterToggles({
  rows,
  selected,
  onChange,
  isSingle = false,
  hasWholeRow = false,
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

  return (
    <ToggleRows>
      {shown.map((row) => {
        const ids = row.chapters.map((chapter) => chapter.id);
        const chosen = ids.filter((id) => selected.includes(id)).length;

        return (
          <ToggleRow
            aside={
              !isSingle && chosen > 0
                ? `${formatCount(chosen)} / ${formatCount(ids.length)}`
                : undefined
            }
            key={row.key}
            title={row.title}
          >
            {hasWholeRow && !isSingle && ids.length > 1 && (
              <ChoiceToggle
                className={WRAPPING}
                onPressedChange={(isOn) => set(ids, isOn)}
                pressed={chosen === ids.length}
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
          </ToggleRow>
        );
      })}
    </ToggleRows>
  );
}
