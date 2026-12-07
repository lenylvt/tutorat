function capitalize(word: string) {
  return word
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("-");
}

/** "jean-marc.dupont2" → "Jean-Marc Dupont": monlycee.net identifiants are prénom.nom plus an optional number. */
export function displayName(identifiant: string) {
  return identifiant
    .replaceAll(/\d+/g, "")
    .split(/[._]/)
    .filter((word) => word.length > 0)
    .map(capitalize)
    .join(" ");
}
