import type { NavGroup } from "./nav-items";

export type Crumb = { label: string; to: string | null };

const HOME: Crumb = { label: "Accueil", to: "/accueil" };

// Pages the menu does not list, reached from the profile menu or a link.
const UNLISTED_SECTIONS: ReadonlyArray<Crumb> = [{ label: "Profil", to: "/profil" }];

function isInside(pathname: string, to: string) {
  return pathname === to || pathname.startsWith(`${to}/`);
}

/**
 * The trail for a path: the menu group (no page of its own), the menu entry, then the title of
 * the screen when it sits deeper than the entry (a lesson, a person's file).
 */
export function crumbsForPath(
  pathname: string,
  groups: ReadonlyArray<NavGroup>,
  pageTitle: string | null,
) {
  let best: { crumb: Crumb; groupLabel: string | null } | null = null;

  for (const group of groups) {
    for (const item of group.items) {
      const to = String(item.to);

      if (isInside(pathname, to) && (!best || to.length > (best.crumb.to ?? "").length)) {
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
