import type { Features, Settings } from "@/shared/settings";

type NumberSetting = {
  [Key in keyof Settings]: Settings[Key] extends number ? Key : never;
}[keyof Settings];

type SwitchSetting = {
  [Key in keyof Settings]: Settings[Key] extends boolean ? Key : never;
}[keyof Settings];

export const NUMBER_SETTINGS = [
  {
    key: "minRequestDelayHours",
    label: "Délai minimum d’une demande",
    unit: "heures",
    max: 336,
    description: "Un élève ne peut pas demander un créneau plus proche que ça.",
  },
  {
    key: "exclusivityHours",
    label: "Exclusivité du tuteur choisi",
    unit: "heures",
    max: 168,
    description: "Le temps pendant lequel seul le tuteur choisi peut accepter.",
  },
  {
    key: "unansweredAlertHours",
    label: "Alerte de demande sans réponse",
    unit: "heures",
    max: 336,
    description: "Après ce temps, la demande apparaît dans le tableau de bord.",
  },
  {
    key: "defaultRoomAlertThreshold",
    label: "Seuil d’alerte d’une salle",
    unit: "personnes",
    max: 1000,
    description: "Au-delà, le planning des salles signale la salle.",
  },
] satisfies ReadonlyArray<{
  key: NumberSetting;
  label: string;
  unit: string;
  max: number;
  description: string;
}>;

export const SWITCH_SETTINGS = [
  {
    key: "isTutorValidationManual",
    label: "Valider les tuteurs à la main",
    description: "Un nouveau tuteur reste en vérification jusqu’à votre accord.",
  },
  {
    key: "isInstallRequiredForTutors",
    label: "Exiger l’installation pour les tuteurs",
    description: "Les tuteurs installent l’app pour recevoir les demandes à temps.",
  },
  {
    key: "isAccessRestricted",
    label: "Limiter l’accès à la liste du lycée",
    description: "Seuls les identifiants de la liste d’accès peuvent se connecter.",
  },
] satisfies ReadonlyArray<{ key: SwitchSetting; label: string; description: string }>;

export const FEATURE_SWITCHES = [
  {
    key: "firstYearTutors",
    label: "Tuteurs de seconde",
    description: "Les élèves de seconde peuvent devenir tuteurs.",
  },
  {
    key: "finalYearStudents",
    label: "Aide aux terminales",
    description: "Les élèves de terminale peuvent demander de l’aide.",
  },
  {
    key: "directChats",
    label: "Messages entre élèves",
    description: "Écrire directement à un tuteur ou à un élève.",
  },
  {
    key: "supportChat",
    label: "Messages à l’équipe",
    description: "Une conversation avec l’équipe pour chacun.",
  },
  {
    key: "reports",
    label: "Signalements",
    description: "Signaler une séance ou un message à l’équipe.",
  },
  {
    key: "rooms",
    label: "Planning des salles",
    description: "Placer les séances dans les salles et les déplacer.",
  },
  { key: "groups", label: "Groupes", description: "Des séances régulières avec les mêmes élèves." },
] satisfies ReadonlyArray<{ key: keyof Features; label: string; description: string }>;
