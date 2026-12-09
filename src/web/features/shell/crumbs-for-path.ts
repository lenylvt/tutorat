import type { Role } from "@/shared/roles";
import { canTutor, isTeam } from "@/shared/roles";

import type { NavGroup } from "./nav-items";
import { EXACT_NAV_PATHS } from "./nav-items";

export type Crumb = { label: string; to: string | null };

const HOME: Crumb = { label: "Accueil", to: "/accueil" };

// Pages the menu does not list, reached from the profile menu or a link.
const UNLISTED_SECTIONS: ReadonlyArray<Crumb> = [{ label: "Profil", to: "/profil" }];

// Home pages match exactly: "/equipe" is the dashboard, not every team page.
function isInside(pathname: string, to: string) {
  return pathname === to || (!EXACT_NAV_PATHS.has(to) && pathname.startsWith(`${to}/`));
}

/**
 * Screens that live outside their parent's path: the menu entry they belong to, so a chapter
 * opened from "Programmes" never reads as part of the dashboard.
 */
function parentEntryFor(pathname: string, roles: ReadonlyArray<Role>) {
  if (pathname.startsWith("/equipe/chapitres/")) {
    return "/equipe/programmes";
  }

  if (pathname.startsWith("/demandes/")) {
    if (canTutor(roles)) {
      return "/demandes-recues";
    }

    return isTeam(roles) ? "/equipe/activite" : "/seances";
  }

  return null;
}

/**
 * The trail for a path: the menu group (no page of its own), the menu entry, then the title of
 * the screen when it sits deeper than the entry (a lesson, a person's file).
 */
export function crumbsForPath(
  pathname: string,
  groups: ReadonlyArray<NavGroup>,
  pageTitle: string | null,
  roles: ReadonlyArray<Role>,
) {
  const parentEntry = parentEntryFor(pathname, roles);
  let best: { crumb: Crumb; groupLabel: string | null } | null = null;

  for (const group of groups) {
    for (const item of group.items) {
      const to = String(item.to);

      const isMatch = parentEntry ? to === parentEntry : isInside(pathname, to);

      if (isMatch && (!best || to.length > (best.crumb.to ?? "").length)) {
        best = { crumb: { label: item.label, to }, groupLabel: group.label };
      }
    }
  }

  if (!best) {
    const unlisted = UNLISTED_SECTIONS.find(
      (section) => section.to && isInside(pathname, section.to),
    );

    best = unlisted ? { crumb: unlisted, groupLabel: null } : null;
  }

  if (!best) {
    return pageTitle ? [HOME, { label: pageTitle, to: null }] : [HOME];
  }

  const crumbs: Array<Crumb> = [];

  if (best.groupLabel) {
    crumbs.push({ label: best.groupLabel, to: null });
  }

  const isDeeper = best.crumb.to !== pathname;

  crumbs.push(isDeeper ? best.crumb : { ...best.crumb, to: null });

  if (isDeeper && pageTitle && pageTitle !== best.crumb.label) {
    crumbs.push({ label: pageTitle, to: null });
  }

  return crumbs;
}
