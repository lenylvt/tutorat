import { describe, expect, it } from "vite-plus/test";

import { crumbsForPath } from "./crumbs-for-path";
import { navGroups } from "./nav-items";
import { DEFAULT_FEATURES } from "@/shared/settings";

const groups = navGroups(["admin"], DEFAULT_FEATURES);

describe("crumbsForPath", () => {
  it("ends on the entry when the page is the entry itself", () => {
    expect(crumbsForPath("/seances", groups, "Mes séances", ["admin"])).toEqual([
      { label: "Mes séances", to: null },
    ]);
  });

  it("puts the group first, without a link", () => {
    expect(crumbsForPath("/equipe/personnes", groups, "Personnes", ["admin"])).toEqual([
      { label: "Suivi", to: null },
      { label: "Personnes", to: null },
    ]);
  });

  it("keeps the entry linked and adds the screen title on a detail page", () => {
    expect(crumbsForPath("/equipe/personnes/abc", groups, "Léa Martin", ["admin"])).toEqual([
      { label: "Suivi", to: null },
      { label: "Personnes", to: "/equipe/personnes" },
      { label: "Léa Martin", to: null },
    ]);
  });

  it("matches the dashboard exactly, not every team page", () => {
    expect(crumbsForPath("/equipe", groups, "Tableau de bord", ["admin"])).toEqual([
      { label: "Suivi", to: null },
      { label: "Tableau de bord", to: null },
    ]);
  });

  it("keeps a chapter under Programmes, not under the dashboard", () => {
    expect(crumbsForPath("/equipe/chapitres/abc", groups, "Calcul", ["admin"])).toEqual([
      { label: "Établissement", to: null },
      { label: "Programmes", to: "/equipe/programmes" },
      { label: "Calcul", to: null },
    ]);
  });

  it("files a request under what the viewer uses to reach requests", () => {
    expect(crumbsForPath("/demandes/abc", groups, "Demande", ["student"])).toEqual([
      { label: "Mes séances", to: "/seances" },
      { label: "Demande", to: null },
    ]);
  });
});
