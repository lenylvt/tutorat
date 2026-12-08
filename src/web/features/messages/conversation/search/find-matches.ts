// One character's searchable form: no accents, lower case. It may be empty (a lone combining
// mark) or longer than one character ("İ"), hence the index map built from it.
function fold(character: string) {
  return character.normalize("NFD").replaceAll(/\p{M}/gu, "").toLowerCase();
}

/**
 * Where `query` occurs in `text`, ignoring case and accents ("eleve" finds "Élève"), as
 * `[start, end)` ranges of the original text.
 */
export function findMatches(text: string, query: string) {
  const needle = fold(query.trim());

  if (needle === "") {
    return [];
  }

  let folded = "";
  const originalIndex: Array<number> = [];
  let offset = 0;

  for (const character of text) {
    const searchable = fold(character);

    for (let index = 0; index < searchable.length; index += 1) {
      originalIndex.push(offset);
    }

    folded += searchable;

    offset += character.length;
  }

  originalIndex.push(text.length);

  const ranges: Array<{ start: number; end: number }> = [];
  let from = folded.indexOf(needle);

  while (from !== -1) {
    const start = originalIndex[from] ?? text.length;
    const endIndex = originalIndex[from + needle.length] ?? text.length;

    ranges.push({ start, end: endIndex });

    from = folded.indexOf(needle, from + needle.length);
  }

  return ranges;
}
