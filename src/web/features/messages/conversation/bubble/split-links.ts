// Stops before closing punctuation, so "voir https://exemple.fr/cours." links without the dot.
// "www." counts only at the start of a word: "awww.fr" or "a@www.fr" stay text.
const LINK_PATTERN = /(?:https?:\/\/|(?<![\w@./-])www\.)[^\s<>]*[^\s<>.,:;!?"'»)\]]/giu;

type TextPart = { kind: "text"; value: string } | { kind: "link"; value: string; href: string };

/** A message's text cut into plain runs and the web addresses in it, in order. */
export function splitLinks(text: string) {
  const parts: Array<TextPart> = [];
  let end = 0;

  for (const match of text.matchAll(LINK_PATTERN)) {
    if (match.index > end) {
      parts.push({ kind: "text", value: text.slice(end, match.index) });
    }

    const [address] = match;

    parts.push({
      kind: "link",
      value: address,
      href: /^https?:\/\//iu.test(address) ? address : `https://${address}`,
    });

    end = match.index + match[0].length;
  }

  if (end < text.length) {
    parts.push({ kind: "text", value: text.slice(end) });
  }

  return parts;
}
