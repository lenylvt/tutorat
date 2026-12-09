import {
  BookOpenIcon,
  CalendarCogIcon,
  CalendarDaysIcon,
  CalendarIcon,
  ClockIcon,
  DoorOpenIcon,
  FileTextIcon,
  FolderIcon,
  HandHelpingIcon,
  HouseIcon,
  InboxIcon,
  LayoutDashboardIcon,
  LayoutGridIcon,
  LifeBuoyIcon,
  ListChecksIcon,
  MessagesSquareIcon,
  PresentationIcon,
  SchoolIcon,
  SettingsIcon,
  UsersIcon,
  UsersRoundIcon,
} from "@/web/lib/icons";
import type { IconComponent } from "@/web/lib/icons";
import type { LinkProps } from "@tanstack/react-router";

import { OPEN_HOURS_NAME } from "@/shared/open-hours-name";
import type { Role } from "@/shared/roles";
import { canAdminister, canTutor, isTeam } from "@/shared/roles";
import type { Features } from "@/shared/settings";

/** Home pages match exactly; every other entry stays lit on its sub-pages. */
export const EXACT_NAV_PATHS = new Set(["/accueil", "/equipe"]);

export type NavItem = { to: NonNullable<LinkProps["to"]>; label: string; icon: IconComponent };

export type NavGroup = {
  label: string | null;
  /** The team's pages (Suivi, Établissement, Administration): the only ones with a breadcrumb. */
  isTeam: boolean;
  items: Array<NavItem>;
};

/** Every destination, grouped by role: the same list in the bottom sheet and the PC sidebar. */
export function navGroups(roles: ReadonlyArray<Role>, features: Features) {
  const groups: Array<NavGroup> = [
    {
      label: null,
      isTeam: false,
      items: [
        { to: "/accueil", label: "Accueil", icon: HouseIcon },
        { to: "/seances", label: "Mes séances", icon: CalendarIcon },
        ...(features.groups
          ? [{ to: "/groupes", label: "Groupes", icon: UsersRoundIcon } satisfies NavItem]
          : []),
        { to: "/messages", label: "Messages", icon: MessagesSquareIcon },
        {
          to: "/fichiers",
          label: canTutor(roles) ? "Bibliothèque" : "Fichiers",
          icon: FolderIcon,
        },
      ],
    },
  ];

  if (roles.includes("student")) {
    groups.push({
      label: "Élève",
      isTeam: false,
      items: [
        { to: "/aide", label: "Demander de l’aide", icon: HandHelpingIcon } satisfies NavItem,
        { to: "/open-hours", label: OPEN_HOURS_NAME, icon: PresentationIcon } satisfies NavItem,
      ],
    });
  }

  if (canTutor(roles)) {
    groups.push({
      label: roles.includes("teacher") ? "Prof" : "Tuteur",
      isTeam: false,
      items: [
        // A student who also teaches already has the entry in their own group.
        ...(roles.includes("teacher") && !roles.includes("student")
          ? [
              {
                to: "/open-hours",
                label: OPEN_HOURS_NAME,
                icon: PresentationIcon,
              } satisfies NavItem,
            ]
          : []),
        { to: "/demandes-recues", label: "Demandes reçues", icon: InboxIcon },
        { to: "/planning", label: "Mon planning", icon: CalendarDaysIcon },
        { to: "/dispos", label: "Mes dispos", icon: ClockIcon },
        { to: "/matieres", label: "Mes matières", icon: BookOpenIcon },
      ],
    });
  }

  if (isTeam(roles)) {
    groups.push({
      label: "Suivi",
      isTeam: true,
      items: [
        { to: "/equipe", label: "Tableau de bord", icon: LayoutDashboardIcon },
        { to: "/equipe/personnes", label: "Personnes", icon: UsersIcon },
        { to: "/equipe/activite", label: "Activité", icon: ListChecksIcon },
        { to: "/equipe/echanges", label: "Échanges", icon: LifeBuoyIcon },
        ...(features.rooms
          ? [
              {
                to: "/equipe/planning",
                label: "Planning des salles",
                icon: LayoutGridIcon,
              } satisfies NavItem,
            ]
          : []),
      ],
    });
  }

  if (canAdminister(roles)) {
    groups.push(
      {
        label: "Établissement",
        isTeam: true,
        items: [
          { to: "/equipe/programmes", label: "Programmes", icon: FileTextIcon },
          { to: "/equipe/classes", label: "Classes", icon: SchoolIcon },
          { to: "/equipe/calendrier", label: "Calendrier", icon: CalendarCogIcon },
          { to: "/equipe/salles", label: "Salles", icon: DoorOpenIcon },
        ],
      },
      {
        label: "Administration",
        isTeam: true,
        items: [{ to: "/equipe/reglages", label: "Réglages", icon: SettingsIcon }],
      },
    );
  }

  return groups;
}
