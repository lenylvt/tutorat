function capitalize(word: string) {
  return word
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("-");
}

/**
 * "jean-marc.dupont2@example.org" → "Jean-Marc Dupont": a first guess from the address,
 * which the person corrects at onboarding.
 */
export function displayName(email: string) {
  return (email.split("@")[0] ?? "")
    .replaceAll(/\d+/g, "")
    .split(/[._]/)
    .filter((word) => word.length > 0)
    .map(capitalize)
    .join(" ");
}
