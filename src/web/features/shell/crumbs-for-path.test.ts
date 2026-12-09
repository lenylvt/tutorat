import { describe, expect, it } from "vite-plus/test";

import { crumbsForPath } from "./crumbs-for-path";
import { navGroups } from "./nav-items";
import { DEFAULT_FEATURES } from "@/shared/settings";

const groups = navGroups(["admin"], DEFAULT_FEATURES);

describe("crumbsForPath", () => {
  it("ends on the entry when the page is the entry itself", () => {
    expect(crumbsForPath("/seances", groups, "Mes séances")).toEqual([
      { label: "Mes séances", to: null },
    ]);
  });

  it("puts the group first, without a link", () => {
    expect(crumbsForPath("/equipe/personnes", groups, "Personnes")).toEqual([
      { label: "Suivi", to: null },
      { label: "Personnes", to: null },
    ]);
  });

  it("keeps the entry linked and adds the screen title on a detail page", () => {
    expect(crumbsForPath("/equipe/personnes/abc", groups, "Léa Martin")).toEqual([
      { label: "Suivi", to: null },
      { label: "Personnes", to: "/equipe/personnes" },
      { label: "Léa Martin", to: null },
    ]);
  });

  it("matches the dashboard exactly, not every team page", () => {
    expect(crumbsForPath("/equipe", groups, "Tableau de bord")).toEqual([
      { label: "Suivi", to: null },
      { label: "Tableau de bord", to: null },
    ]);
  });
});
