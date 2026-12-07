import { describe, expect, test } from "vite-plus/test";

import { displayName } from "./display-name";

describe("displayName", () => {
  test("turns prénom.nom@domain into a name", () => {
    expect(displayName("jean-marc.dupont2@example.org")).toBe("Jean-Marc Dupont");
  });

  test("keeps a single word", () => {
    expect(displayName("lea@example.org")).toBe("Lea");
  });
});
