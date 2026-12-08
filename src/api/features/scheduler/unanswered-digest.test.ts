import { describe, expect, it } from "vite-plus/test";

import { unansweredDigest } from "./unanswered-digest";

const lea = { studentName: "Léa", chapterTitle: "Fonctions" };
const tom = { studentName: "Tom", chapterTitle: "Probabilités" };
const ines = { studentName: "Inès", chapterTitle: "Suites" };

describe("unansweredDigest", () => {
  it("keeps the single-request wording", () => {
    expect(unansweredDigest([lea])).toEqual({
      title: "Demande sans réponse",
      body: "Léa attend un tuteur en Fonctions.",
    });
  });

  it("names everyone up to three requests", () => {
    expect(unansweredDigest([lea, tom, ines])).toEqual({
      title: "3 demandes sans réponse",
      body: "Léa (Fonctions), Tom (Probabilités) et Inès (Suites) attendent un tuteur.",
    });
  });

  it("counts the rest past two names", () => {
    expect(unansweredDigest([lea, tom, ines, lea, tom]).body).toBe(
      "Léa (Fonctions), Tom (Probabilités) et 3 autres attendent un tuteur.",
    );
  });
});
