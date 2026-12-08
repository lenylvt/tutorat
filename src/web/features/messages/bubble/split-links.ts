// Stops before closing punctuation, so "voir https://exemple.fr/cours." links without the dot.
const LINK_PATTERN = /https?:\/\/[^\s<>]*[^\s<>.,:;!?"'»)\]]/giu;

type TextPart = { kind: "text" | "link"; value: string };

/** A message's text cut into plain runs and the web addresses in it, in order. */
export function splitLinks(text: string) {
  const parts: Array<TextPart> = [];
  let end = 0;

  for (const match of text.matchAll(LINK_PATTERN)) {
    if (match.index > end) {
      parts.push({ kind: "text", value: text.slice(end, match.index) });
    }

    parts.push({ kind: "link", value: match[0] });

    end = match.index + match[0].length;
  }

  if (end < text.length) {
    parts.push({ kind: "text", value: text.slice(end) });
  }

  return parts;
}
