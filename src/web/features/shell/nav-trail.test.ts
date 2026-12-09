import { describe, expect, it } from "vite-plus/test";

import { DEFAULT_FEATURES } from "@/shared/settings";

import { navGroups } from "./nav-items";
import { crumbsOf, isTeamTrail, nextTrail, withTitle } from "./nav-trail";

const roles = ["admin"] as const;
const groups = navGroups(roles, DEFAULT_FEATURES);

function walk(...places: Array<[string, string]>) {
  return places.reduce<ReturnType<typeof nextTrail>>((trail, [href, title]) => {
    const pathname = href.split("?")[0] ?? href;
    const next = nextTrail(trail, { pathname, href }, groups, roles);

    return next && withTitle(next, pathname, title);
  }, null);
}

describe("nextTrail", () => {
  it("keeps a conversation opened from Échanges under Échanges", () => {
    const trail = walk(
      ["/equipe/echanges?onglet=conversations", "Échanges"],
      ["/messages/abc", "Séance · lundi"],
    );

    expect(trail?.entryTo).toBe("/equipe/echanges");

    expect(trail && crumbsOf(trail, groups)).toEqual([
      { label: "Suivi", href: null },
      { label: "Échanges", href: "/equipe/echanges?onglet=conversations" },
      { label: "Séance · lundi", href: null },
    ]);
  });

  it("continues through every screen opened from there", () => {
    const trail = walk(
      ["/equipe/activite", "Activité"],
      ["/seances/l1", "Maths"],
      ["/messages/c1", "Chat"],
    );

    expect(trail && crumbsOf(trail, groups).map((crumb) => crumb.label)).toEqual([
      "Suivi",
      "Activité",
      "Maths",
      "Chat",
    ]);
  });

  it("cuts the trail when a screen already in it opens again", () => {
    const trail = walk(
      ["/equipe/activite", "Activité"],
      ["/seances/l1", "Maths"],
      ["/messages/c1", "Chat"],
      ["/seances/l1", "Maths"],
    );

    expect(trail?.steps.map((step) => step.pathname)).toEqual(["/seances/l1"]);
  });

  it("starts over at a menu entry", () => {
    const trail = walk(
      ["/equipe/echanges", "Échanges"],
      ["/messages/abc", "Chat"],
      ["/messages", "Messages"],
    );

    expect(trail).toEqual({ entryTo: "/messages", entryHref: "/messages", steps: [] });
  });

  it("files a screen opened with no trail under its own entry", () => {
    const trail = walk(["/equipe/chapitres/abc", "Calcul"]);

    expect(trail && crumbsOf(trail, groups)).toEqual([
      { label: "Établissement", href: null },
      { label: "Programmes", href: "/equipe/programmes" },
      { label: "Calcul", href: null },
    ]);
  });
});

describe("isTeamTrail", () => {
  it("shows the breadcrumb on the team's pages only", () => {
    const team = walk(["/equipe/personnes", "Personnes"]);
    const own = walk(["/seances", "Mes séances"], ["/seances/l1", "Maths"]);

    expect(team && isTeamTrail(team, groups)).toBe(true);
    expect(own && isTeamTrail(own, groups)).toBe(false);
  });
});
