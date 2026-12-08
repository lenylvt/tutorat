import type { ReactNode } from "react";

import { findMatches } from "./find-matches";

/** Text with each occurrence of the searched words marked. */
export function HighlightedText({ text, query }: { text: string; query: string }) {
  const ranges = findMatches(text, query);

  if (ranges.length === 0) {
    return text;
  }

  const pieces: Array<ReactNode> = [];
  let from = 0;

  for (const { start, end } of ranges) {
    pieces.push(
      text.slice(from, start),
      <mark className="rounded-sm bg-warning/32 text-inherit" key={start}>
        {text.slice(start, end)}
      </mark>,
    );

    from = end;
  }

  pieces.push(text.slice(from));

  return pieces;
}
