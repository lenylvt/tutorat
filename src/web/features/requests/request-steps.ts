import type { RequestKind } from "@/shared/requests";

/** What each step of the request form asks, in the words the student reads. */
export const STEP_COPY = {
  kind: {
    label: "Type d’aide",
    title: "De quelle aide avez-vous besoin ?",
    description: "Une séance au lycée, ou une question rapide par chat.",
  },
  subject: {
    label: "Chapitre",
    title: "Sur quel chapitre ?",
    description: "La matière, le chapitre et, si vous voulez, un tuteur précis.",
  },
  slots: {
    label: "Créneaux",
    title: "Quand êtes-vous libre ?",
    description: "Choisissez plusieurs heures : un tuteur acceptera plus vite.",
  },
  message: {
    label: "Envoi",
    title: "Un mot pour le tuteur",
    description: "Facultatif. Relisez, puis envoyez la demande.",
  },
  question: {
    label: "Question",
    title: "Votre question",
    description: "Le tuteur qui la prend vous répond dans Messages.",
  },
} as const;

export type StepKey = keyof typeof STEP_COPY;

export const STEPS = {
  lesson: ["kind", "subject", "slots", "message"],
  chat: ["kind", "subject", "question"],
} as const satisfies Record<RequestKind, ReadonlyArray<StepKey>>;
