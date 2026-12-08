/** "Inès écrit…", "Inès et Noah écrivent…", then "Plusieurs personnes écrivent…". */
export function typingLabel(names: ReadonlyArray<string>) {
  const firstNames = names.map((name) => name.split(" ")[0] || name);

  if (firstNames.length === 0) {
    return null;
  }

  if (firstNames.length === 1) {
    return `${firstNames[0]} écrit…`;
  }

  return firstNames.length === 2
    ? `${firstNames[0]} et ${firstNames[1]} écrivent…`
    : "Plusieurs personnes écrivent…";
}
