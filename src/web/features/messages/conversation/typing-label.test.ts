import { describe, expect, it } from "vite-plus/test";

import { typingLabel } from "./typing-label";

describe("typingLabel", () => {
  it("names one or two people by their first name", () => {
    expect(typingLabel(["Inès Garnier"])).toBe("Inès écrit…");

    expect(typingLabel(["Inès Garnier", "Noah Robert"])).toBe("Inès et Noah écrivent…");
  });

  it("stops naming from three people, and says nothing for nobody", () => {
    expect(typingLabel(["Inès Garnier", "Noah Robert", "Léa Martin"])).toBe(
      "Plusieurs personnes écrivent…",
    );

    expect(typingLabel([])).toBeNull();
  });
});
