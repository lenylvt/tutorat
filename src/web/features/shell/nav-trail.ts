import type { Role } from "@/shared/roles";
import { canTutor, isTeam } from "@/shared/roles";
import type { NavTrail } from "@/web/lib/screen/nav-trail-store";

import type { NavGroup } from "./nav-items";
import { EXACT_NAV_PATHS } from "./nav-items";

export type Crumb = { label: string; href: string | null };

// Reached from the profile menu, not the menu: still a place a trail starts from.
const UNLISTED_ENTRIES: ReadonlyArray<{ to: string; label: string }> = [
  { to: "/profil", label: "Profil" },
];

// Older screens drop off the front, so the trail stays one line.
const MAX_STEPS = 3;

// Home pages match exactly: "/equipe" is the dashboard, not every team page.
function isInside(pathname: string, to: string) {
  return pathname === to || (!EXACT_NAV_PATHS.has(to) && pathname.startsWith(`${to}/`));
}

/**
 * Screens that live outside their parent's path, opened with no trail to follow (a link from a
 * notification, a reload without history): the menu entry they belong to.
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

function entries(groups: ReadonlyArray<NavGroup>) {
  return [
    ...groups.flatMap((group) =>
      group.items.map((item) => ({ to: String(item.to), label: item.label, group })),
    ),
    ...UNLISTED_ENTRIES.map((entry) => ({ ...entry, group: null })),
  ];
}

/** The menu entry a path belongs to by itself: the longest entry it sits in. */
export function entryForPath(
  pathname: string,
  groups: ReadonlyArray<NavGroup>,
  roles: ReadonlyArray<Role>,
) {
  const parent = parentEntryFor(pathname, roles);
  let best: string | null = null;

  for (const { to } of entries(groups)) {
    const isMatch = parent ? to === parent : isInside(pathname, to);

    if (isMatch && (!best || to.length > best.length)) {
      best = to;
    }
  }

  return best;
}

type Place = { pathname: string; href: string };

/**
 * The trail after a navigation. A menu entry starts a new trail; any other screen continues the
 * one it was opened from, so a conversation opened from "Échanges" stays under "Échanges". Going
 * back to a screen already in the trail cuts it there.
 */
export function nextTrail(
  previous: NavTrail | null,
  place: Place,
  groups: ReadonlyArray<NavGroup>,
  roles: ReadonlyArray<Role>,
) {
  const entry = entryForPath(place.pathname, groups, roles);

  if (entry === place.pathname) {
    return { entryTo: entry, entryHref: place.href, steps: [] } satisfies NavTrail;
  }

  if (!previous) {
    return entry
      ? ({
          entryTo: entry,
          entryHref: entry,
          steps: [{ pathname: place.pathname, href: place.href, title: null }],
        } satisfies NavTrail)
      : null;
  }

  const index = previous.steps.findIndex((step) => step.pathname === place.pathname);

  if (index >= 0) {
    const kept = previous.steps.slice(0, index + 1);

    return {
      ...previous,
      steps: kept.map((step, at) => (at === index ? { ...step, href: place.href } : step)),
    } satisfies NavTrail;
  }

  return {
    ...previous,
    steps: [...previous.steps, { pathname: place.pathname, href: place.href, title: null }].slice(
      -MAX_STEPS,
    ),
  } satisfies NavTrail;
}

/** The title the screen published, kept on its step so the trail still names it later. */
export function withTitle(trail: NavTrail, pathname: string, title: string) {
  const last = trail.steps.at(-1);

  if (!last || last.pathname !== pathname || last.title === title) {
    return trail;
  }

  return { ...trail, steps: [...trail.steps.slice(0, -1), { ...last, title }] } satisfies NavTrail;
}

/** Breadcrumbs belong to the team's pages only: students, tutors and teachers navigate by the menu. */
export function isTeamTrail(trail: NavTrail, groups: ReadonlyArray<NavGroup>) {
  return groups.some(
    (group) => group.isTeam && group.items.some((item) => String(item.to) === trail.entryTo),
  );
}

/**
 * What the breadcrumb reads: the menu group (no page of its own), the entry, then each screen
 * opened since, the last one unlinked.
 */
export function crumbsOf(trail: NavTrail, groups: ReadonlyArray<NavGroup>) {
  const entry = entries(groups).find((candidate) => candidate.to === trail.entryTo);

  if (!entry) {
    return [];
  }

  const steps = trail.steps.filter((step) => step.title !== null);
  const crumbs: Array<Crumb> = [];

  if (entry.group?.label) {
    crumbs.push({ label: entry.group.label, href: null });
  }

  crumbs.push({ label: entry.label, href: steps.length > 0 ? trail.entryHref : null });

  steps.forEach((step, index) => {
    crumbs.push({
      label: step.title ?? "",
      href: index === steps.length - 1 ? null : step.href,
    });
  });

  return crumbs;
}
