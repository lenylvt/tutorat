import { canTutor, isTeam } from "@/shared/roles";
import type { Role } from "@/shared/roles";
import type { Level } from "@/shared/levels";

import { needsClass } from "./needs-class";
import type { OnboardingStepSlug } from "./onboarding-search";

/** What each step of the first visit asks, in the words the person reads. */
export const ONBOARDING_STEP_COPY = {
  info: {
    slug: "bienvenue",
    label: "Bienvenue",
    title: "Bienvenue au tutorat",
    description: "Comment ça marche, avant de commencer.",
  },
  role: {
    slug: "profil",
    label: "Profil",
    title: "Vous êtes…",
    description: "Votre nom, tel que les autres le verront, et votre profil.",
  },
  school: {
    slug: "classe",
    label: "Classe",
    title: "Votre classe",
    description: "Pour vous proposer les bons chapitres.",
  },
  chapters: {
    slug: "chapitres",
    label: "Chapitres",
    title: "Vos chapitres",
    description: "Vous recevrez les demandes sur ces chapitres.",
  },
  availability: {
    slug: "dispos",
    label: "Dispos",
    title: "Vos dispos",
    description: "Les heures où vous pouvez aider, semaine A et B. Vous pourrez les changer.",
  },
  capacity: {
    slug: "seances",
    label: "Séances",
    title: "Taille des séances",
    description: "Combien d’élèves à la fois au plus.",
  },
  charter: {
    slug: "engagement",
    label: "Engagement",
    title: "Être tuteur",
    description: "Ce qu’on attend de vous, avant votre première séance.",
  },
  install: {
    slug: "installer",
    label: "Installer",
    title: "Installer l’app",
    description: "Pour recevoir les notifications.",
  },
} as const satisfies Record<
  string,
  { slug: OnboardingStepSlug; label: string; title: string; description: string }
>;

export type OnboardingStepKey = keyof typeof ONBOARDING_STEP_COPY;

export type OnboardingRole = "student" | "teacher";

type Person = {
  classId: string | null;
  level: Level | null;
  roles: ReadonlyArray<Role>;
  infoAcceptedAt: string | null;
};

const TUTOR_STEPS = ["chapters", "availability", "capacity"] as const;

/**
 * The steps of this person's first visit. Former students and team-only accounts read and install; everyone else
 * says who they are and their name, a student gives a class, and the tutor steps follow once the server has made
 * them a tutor, so the list grows when the profile is saved. A student tutor then reads and
 * accepts what tutoring asks of them.
 */
export function onboardingSteps(person: Person, role: OnboardingRole) {
  const isTeamOnly =
    isTeam(person.roles) && !person.roles.includes("student") && !canTutor(person.roles);

  if (person.level === "alumni" || isTeamOnly) {
    return ["info", "install"] as const satisfies ReadonlyArray<OnboardingStepKey>;
  }

  return [
    "info",
    "role",
    ...(role === "student" ? (["school"] as const) : []),
    ...(canTutor(person.roles) ? TUTOR_STEPS : []),
    // Student tutors only: a teacher already teaches.
    ...(role === "student" && canTutor(person.roles) ? (["charter"] as const) : []),
    "install",
  ] satisfies ReadonlyArray<OnboardingStepKey>;
}

/** Why a step cannot be left yet, or null: only the answers the server must hold first. */
export function onboardingBlocker(step: OnboardingStepKey, person: Person, role: OnboardingRole) {
  if (step === "info" && person.infoAcceptedAt === null) {
    return "info";
  }

  if (step === "school" && needsClass(person)) {
    return "school";
  }

  if (step === "role" && role === "teacher" && !person.roles.includes("teacher")) {
    return "role";
  }

  return null;
}
