import type { GroupStepSlug } from "../new-group-search";

/** What each step of the group form asks, in the words the tutor reads. */
export const GROUP_STEP_COPY = {
  students: {
    slug: "eleves",
    label: "Élèves",
    title: "Quels élèves suivez-vous ?",
    description:
      "Chacun reçoit une invitation et l’accepte ou la refuse. Vous pourrez en ajouter plus tard.",
  },
  topic: {
    slug: "sujet",
    label: "Sujet",
    title: "Sur quoi porte le groupe ?",
    description: "La matière, et les chapitres si le groupe en vise certains.",
  },
  schedule: {
    slug: "creneaux",
    label: "Créneaux",
    title: "Quand le groupe se retrouve-t-il ?",
    description:
      "Chaque créneau revient toutes les semaines, ou une sur deux. Seules vos heures libres sont proposées.",
  },
  review: {
    slug: "envoi",
    label: "Envoi",
    title: "Nommez le groupe",
    description: "Relisez, puis envoyez les invitations.",
  },
} as const satisfies Record<
  string,
  { slug: GroupStepSlug; label: string; title: string; description: string }
>;

export type GroupStepKey = keyof typeof GROUP_STEP_COPY;

export const GROUP_STEPS = [
  "students",
  "topic",
  "schedule",
  "review",
] as const satisfies ReadonlyArray<GroupStepKey>;
