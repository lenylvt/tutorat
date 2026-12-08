import { describe, expect, it } from "vite-plus/test";

import { splitLinks } from "./split-links";

describe("splitLinks", () => {
  it("keeps text without an address as one run", () => {
    expect(splitLinks("Rendez-vous en salle B12")).toEqual([
      { kind: "text", value: "Rendez-vous en salle B12" },
    ]);
  });

  it("cuts the addresses out of the text, in order", () => {
    expect(splitLinks("Regarde https://exemple.fr/cours puis http://a.fr/b?c=1#d ok")).toEqual([
      { kind: "text", value: "Regarde " },
      { kind: "link", value: "https://exemple.fr/cours" },
      { kind: "text", value: " puis " },
      { kind: "link", value: "http://a.fr/b?c=1#d" },
      { kind: "text", value: " ok" },
    ]);
  });

  it("leaves closing punctuation out of the address", () => {
    expect(splitLinks("(voir https://exemple.fr/fiche.pdf).")).toEqual([
      { kind: "text", value: "(voir " },
      { kind: "link", value: "https://exemple.fr/fiche.pdf" },
      { kind: "text", value: ")." },
    ]);
  });

  it("links an address that is the whole message", () => {
    expect(splitLinks("https://www.youtube.com/watch?v=abc")).toEqual([
      { kind: "link", value: "https://www.youtube.com/watch?v=abc" },
    ]);
  });

  it("does not link a scheme other than the web's", () => {
    expect(splitLinks("javascript:alert(1)")).toEqual([
      { kind: "text", value: "javascript:alert(1)" },
    ]);
  });
});
