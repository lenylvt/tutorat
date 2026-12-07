function fold(text: string) {
  return text
    .normalize("NFD")
    .replaceAll(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Accent- and case-insensitive "contains", for list filters. */
export function matchesText(query: string, ...fields: ReadonlyArray<string | null | undefined>) {
  const needle = fold(query.trim());

  return (
    needle === "" ||
    fields.some((field) => field !== null && field !== undefined && fold(field).includes(needle))
  );
}
