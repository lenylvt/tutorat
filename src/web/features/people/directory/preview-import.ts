import { displayName } from "@/shared/display-name";
import { parseIdentifiants } from "@/shared/team/parse-identifiants";
import { newPersonSchema } from "@/shared/team/new-person";

export function previewImport(text: string, people: ReadonlyArray<{ email: string }>) {
  const { addresses, invalid } = parseIdentifiants(text);
  const existing = new Set(people.map((person) => person.email));
  const skipped = addresses.filter((email) => existing.has(email));

  const accounts = addresses.flatMap((email) => {
    if (existing.has(email)) {
      return [];
    }

    const parsed = newPersonSchema.safeParse({
      email,
      name: displayName(email),
      roles: ["student"],
      level: null,
      track: null,
      classId: null,
    });

    if (parsed.success) {
      return [parsed.data];
    }

    invalid.push(email);

    return [];
  });

  return { accounts, skipped, invalid };
}
