import {
  ArchiveIcon,
  BellRingIcon,
  BookOpenIcon,
  CalendarCogIcon,
  CalendarDaysIcon,
  CalendarIcon,
  ClockIcon,
  DoorOpenIcon,
  FileTextIcon,
  FlagIcon,
  FolderIcon,
  HandHelpingIcon,
  HouseIcon,
  InboxIcon,
  LayoutDashboardIcon,
  LayoutGridIcon,
  LifeBuoyIcon,
  ListChecksIcon,
  MessagesSquareIcon,
  ScrollTextIcon,
  SchoolIcon,
  SettingsIcon,
  UsersIcon,
  UsersRoundIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { LinkProps } from "@tanstack/react-router";

import type { Role } from "@/shared/roles";
import { canAdminister, isTeam } from "@/shared/roles";
import type { Features } from "@/shared/settings";

export type NavItem = { to: NonNullable<LinkProps["to"]>; label: string; icon: LucideIcon };

export type NavGroup = { label: string | null; items: Array<NavItem> };

/** Every destination, grouped by role: the same list in the bottom sheet and the PC sidebar. */
export function navGroups(roles: ReadonlyArray<Role>, features: Features) {
  const groups: Array<NavGroup> = [
    {
      label: null,
      items: [
        { to: "/accueil", label: "Accueil", icon: HouseIcon },
        { to: "/seances", label: "Mes séances", icon: CalendarIcon },
        ...(features.groups
          ? [{ to: "/groupes", label: "Groupes", icon: UsersRoundIcon } satisfies NavItem]
          : []),
        { to: "/messages", label: "Messages", icon: MessagesSquareIcon },
        {
          to: "/fichiers",
          label: roles.includes("tutor") ? "Bibliothèque" : "Fichiers",
          icon: FolderIcon,
        },
      ],
    },
  ];

  if (roles.includes("student")) {
    groups.push({
      label: "Élève",
      items: [
        { to: "/aide", label: "Demander de l’aide", icon: HandHelpingIcon } satisfies NavItem,
      ],
    });
  }

  if (roles.includes("tutor")) {
    groups.push({
      label: "Tuteur",
      items: [
        { to: "/demandes-recues", label: "Demandes reçues", icon: InboxIcon },
        { to: "/planning", label: "Mon planning", icon: CalendarDaysIcon },
        { to: "/dispos", label: "Mes dispos", icon: ClockIcon },
        { to: "/matieres", label: "Mes matières", icon: BookOpenIcon },
      ],
    });
  }

  if (isTeam(roles)) {
    const administer = canAdminister(roles);

    groups.push({
      label: "Équipe",
      items: [
        { to: "/equipe", label: "Tableau de bord", icon: LayoutDashboardIcon },
        { to: "/equipe/personnes", label: "Personnes", icon: UsersIcon },
        { to: "/equipe/seances", label: "Séances", icon: CalendarIcon },
        { to: "/equipe/demandes", label: "Demandes", icon: ListChecksIcon },
        ...(features.groups
          ? [{ to: "/equipe/groupes", label: "Groupes", icon: UsersRoundIcon } satisfies NavItem]
          : []),
        { to: "/equipe/conversations", label: "Conversations", icon: MessagesSquareIcon },
        ...(features.supportChat
          ? [{ to: "/equipe/support", label: "Support", icon: LifeBuoyIcon } satisfies NavItem]
          : []),
        ...(features.reports
          ? [
              {
                to: "/equipe/signalements",
                label: "Signalements",
                icon: FlagIcon,
              } satisfies NavItem,
            ]
          : []),
        ...(features.rooms
          ? [
              {
                to: "/equipe/planning",
                label: "Planning des salles",
                icon: LayoutGridIcon,
              } satisfies NavItem,
            ]
          : []),
        { to: "/equipe/notifications", label: "Notifications groupées", icon: BellRingIcon },
        ...(administer
          ? [{ to: "/equipe/salles", label: "Salles", icon: DoorOpenIcon } satisfies NavItem]
          : []),
        ...(administer
          ? [
              {
                to: "/equipe/programmes",
                label: "Programmes",
                icon: FileTextIcon,
              } satisfies NavItem,
            ]
          : []),
        ...(administer
          ? [
              {
                to: "/equipe/calendrier",
                label: "Calendrier",
                icon: CalendarCogIcon,
              } satisfies NavItem,
            ]
          : []),
        ...(administer
          ? [
              {
                to: "/equipe/classes",
                label: "Classes et langues",
                icon: SchoolIcon,
              } satisfies NavItem,
            ]
          : []),
        ...(administer
          ? [{ to: "/equipe/reglages", label: "Réglages", icon: SettingsIcon } satisfies NavItem]
          : []),
        ...(roles.includes("admin")
          ? [{ to: "/equipe/journal", label: "Journal", icon: ScrollTextIcon } satisfies NavItem]
          : []),
        ...(administer
          ? [
              {
                to: "/equipe/archiver",
                label: "Archiver l’année",
                icon: ArchiveIcon,
              } satisfies NavItem,
            ]
          : []),
      ],
    });
  }

  return groups;
}
