import type { OpenHourStepSlug } from "../new-open-hour-search";

/** What each step of the Open Hour form asks, in the words the teacher reads. */
export const OPEN_HOUR_STEP_COPY = {
  audience: {
    slug: "eleves",
    label: "Élèves",
    title: "Pour quels élèves ?",
    description:
      "Seuls ces élèves voient la séance et sont prévenus. Ne cochez rien pour l’ouvrir à tous.",
  },
  topic: {
    slug: "sujet",
    label: "Sujet",
    title: "Sur quoi porte la séance ?",
    description: "La matière, et les chapitres si la séance en vise certains.",
  },
  when: {
    slug: "quand",
    label: "Créneau",
    title: "Quand a-t-elle lieu ?",
    description: "Seules les heures où vous êtes libre sont proposées.",
  },
  room: {
    slug: "salle",
    label: "Salle et places",
    title: "Où, et pour combien d’élèves ?",
    description: "Les salles ouvertes pour vous sur ce créneau, avec leurs places libres.",
  },
  review: {
    slug: "envoi",
    label: "Envoi",
    title: "Un mot pour les élèves",
    description: "Facultatif. Relisez, puis ouvrez la séance.",
  },
} as const satisfies Record<
  string,
  { slug: OpenHourStepSlug; label: string; title: string; description: string }
>;

export type OpenHourStepKey = keyof typeof OPEN_HOUR_STEP_COPY;

export const OPEN_HOUR_STEPS = [
  "audience",
  "topic",
  "when",
  "room",
  "review",
] as const satisfies ReadonlyArray<OpenHourStepKey>;
