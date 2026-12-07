import { describe, expect, test } from "vite-plus/test";

import { displayName } from "./display-name";

describe("displayName", () => {
  test("turns prénom.nom into a name", () => {
    expect(displayName("jean-marc.dupont2")).toBe("Jean-Marc Dupont");
  });

  test("keeps a single word", () => {
    expect(displayName("lea")).toBe("Lea");
  });
});
