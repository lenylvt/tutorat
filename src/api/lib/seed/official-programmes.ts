/* oxlint-disable max-lines -- reference data: the whole starting programme reads best in one list */
import type { Track } from "../../../shared/levels";

type SeedChapters = { level: "2nde" | "1re"; track?: Track; titles: Array<string> };

type SeedSubject = {
  name: string;
  track?: Track;
  isOrientation?: boolean;
  chapters: Array<SeedChapters>;
};

const LANGUAGE_SKILLS = [
  "Compréhension écrite",
  "Compréhension orale",
  "Expression écrite",
  "Expression orale",
  "Grammaire",
  "Vocabulaire",
];

function languageSubject(name: string) {
  return {
    name,
    chapters: [
      { level: "2nde", titles: LANGUAGE_SKILLS },
      { level: "1re", titles: LANGUAGE_SKILLS },
    ],
  } satisfies SeedSubject;
}

/**
 * Starting point drawn from the official programmes (2nde GT, 1re générale and STMG).
 * Imported once into D1; the staff edits it from the site afterwards.
 */
export const OFFICIAL_PROGRAMMES: Array<SeedSubject> = [
  {
    name: "Mathématiques",
    chapters: [
      {
        level: "2nde",
        titles: [
          "Nombres et calculs",
          "Intervalles, inégalités et valeur absolue",
          "Équations et inéquations",
          "Vecteurs",
          "Droites du plan",
          "Fonctions : généralités",
          "Fonctions de référence",
          "Variations et extremums",
          "Statistiques",
          "Probabilités",
          "Échantillonnage",
          "Algorithmique et programmation",
        ],
      },
      {
        level: "1re",
        track: "generale",
        titles: [
          "Suites numériques",
          "Second degré",
          "Dérivation",
          "Fonction exponentielle",
          "Trigonométrie",
          "Produit scalaire",
          "Géométrie repérée",
          "Probabilités conditionnelles",
          "Variables aléatoires",
          "Algorithmique et programmation",
        ],
      },
      {
        level: "1re",
        track: "stmg",
        titles: [
          "Suites arithmétiques et géométriques",
          "Fonctions du second degré",
          "Dérivation",
          "Statistiques à deux variables",
          "Probabilités conditionnelles",
          "Variables aléatoires",
          "Algorithmique et programmation",
        ],
      },
    ],
  },
  {
    name: "Français",
    chapters: [
      {
        level: "2nde",
        titles: [
          "La poésie du Moyen Âge au XVIIIe siècle",
          "La littérature d’idées et la presse du XIXe au XXIe siècle",
          "Le roman et le récit du XVIIIe au XXIe siècle",
          "Le théâtre du XVIIe au XXIe siècle",
          "Commentaire de texte",
          "Contraction et essai",
        ],
      },
      {
        level: "1re",
        titles: [
          "La poésie du XIXe au XXIe siècle",
          "La littérature d’idées du XVIe au XVIIIe siècle",
          "Le roman et le récit du Moyen Âge au XXIe siècle",
          "Le théâtre du XVIIe au XXIe siècle",
          "Commentaire de texte",
          "Dissertation",
          "Contraction et essai",
          "Oral de l’EAF",
        ],
      },
    ],
  },
  {
    name: "Histoire-géographie",
    chapters: [
      {
        level: "2nde",
        titles: [
          "La Méditerranée antique",
          "La Méditerranée médiévale",
          "L’ouverture atlantique",
          "Renaissance, humanisme et réformes",
          "L’affirmation de l’État dans le royaume de France",
          "Les sociétés des XVIIe et XVIIIe siècles",
          "Sociétés et environnements",
          "Territoires, populations et développement",
          "Des mobilités généralisées",
          "L’Afrique australe",
        ],
      },
      {
        level: "1re",
        titles: [
          "L’Europe face aux révolutions",
          "La France dans l’Europe des nationalités",
          "La Troisième République avant 1914",
          "La Première Guerre mondiale",
          "La métropolisation",
          "Les espaces de la production",
          "Les espaces ruraux",
          "La Chine : des recompositions spatiales",
        ],
      },
    ],
  },
  languageSubject("Anglais"),
  languageSubject("Espagnol"),
  languageSubject("Allemand"),
  {
    name: "Physique-chimie",
    chapters: [
      {
        level: "2nde",
        titles: [
          "Description d’un système chimique",
          "Modélisation des transformations",
          "Mouvement et interactions",
          "Ondes et signaux : le son",
          "Ondes et signaux : la lumière",
          "Signaux électriques",
        ],
      },
      {
        level: "1re",
        track: "generale",
        titles: [
          "Suivi de l’évolution d’un système (oxydoréduction, dosages)",
          "De la structure à la cohésion des entités",
          "Propriétés physico-chimiques et synthèses",
          "Conversions d’énergie : combustions",
          "Mouvement et interactions",
          "L’énergie : conversions et transferts",
          "Ondes mécaniques",
          "La lumière : images et couleurs",
        ],
      },
    ],
  },
  {
    name: "SVT",
    chapters: [
      {
        level: "2nde",
        titles: [
          "L’organisation du vivant : la cellule",
          "La biodiversité et son évolution",
          "Géosciences et dynamique des paysages",
          "Agrosystèmes et développement durable",
          "Procréation et sexualité humaine",
          "Microorganismes et santé",
        ],
      },
      {
        level: "1re",
        track: "generale",
        titles: [
          "Transmission, variation et expression du patrimoine génétique",
          "La dynamique interne de la Terre",
          "Écosystèmes et services environnementaux",
          "Variation génétique et santé",
          "Le fonctionnement du système immunitaire",
        ],
      },
    ],
  },
  {
    name: "SES",
    chapters: [
      {
        level: "2nde",
        titles: [
          "Comment raisonnent les économistes, sociologues et politistes ?",
          "Comment crée-t-on des richesses ?",
          "Comment se forment les prix sur un marché ?",
          "Comment devenons-nous des acteurs sociaux ?",
          "Comment s’organise la vie politique ?",
        ],
      },
      {
        level: "1re",
        track: "generale",
        titles: [
          "Le marché concurrentiel",
          "Les marchés imparfaitement concurrentiels",
          "Les défaillances du marché",
          "Le financement des agents économiques",
          "La monnaie et sa création",
          "La socialisation",
          "Les liens sociaux",
          "Le vote",
        ],
      },
    ],
  },
  {
    name: "SNT",
    chapters: [
      {
        level: "2nde",
        titles: [
          "Internet",
          "Le Web",
          "Les réseaux sociaux",
          "Les données structurées",
          "Localisation, cartographie et mobilité",
          "Informatique embarquée et objets connectés",
          "La photographie numérique",
        ],
      },
    ],
  },
  {
    name: "Enseignement scientifique",
    track: "generale",
    chapters: [
      {
        level: "1re",
        titles: [
          "Une longue histoire de la matière",
          "Le Soleil, notre source d’énergie",
          "La Terre, un astre singulier",
          "Son et musique",
        ],
      },
    ],
  },
  {
    name: "NSI",
    track: "generale",
    chapters: [
      {
        level: "1re",
        titles: [
          "Représentation des données : types de base",
          "Types construits",
          "Traitement de données en tables",
          "Interactions sur le Web",
          "Architectures matérielles et systèmes d’exploitation",
          "Langages et programmation",
          "Algorithmique",
        ],
      },
    ],
  },
  {
    name: "HGGSP",
    track: "generale",
    chapters: [
      {
        level: "1re",
        titles: [
          "Comprendre un régime politique : la démocratie",
          "Analyser les dynamiques des puissances internationales",
          "Étudier les divisions politiques du monde : les frontières",
          "S’informer : un regard critique sur les sources",
          "Analyser les relations entre États et religions",
        ],
      },
    ],
  },
  {
    name: "HLP",
    track: "generale",
    chapters: [
      { level: "1re", titles: ["Les pouvoirs de la parole", "Les représentations du monde"] },
    ],
  },
  {
    name: "LLCER anglais",
    track: "generale",
    chapters: [{ level: "1re", titles: ["Imaginaires", "Rencontres"] }],
  },
  {
    name: "Management",
    track: "stmg",
    chapters: [
      {
        level: "1re",
        titles: [
          "Qui sont les organisations ?",
          "Comment manager une organisation ?",
          "Quelles sont les finalités et les objectifs des organisations ?",
        ],
      },
    ],
  },
  {
    name: "Sciences de gestion et numérique",
    track: "stmg",
    chapters: [
      {
        level: "1re",
        titles: [
          "L’individu au sein de l’organisation",
          "La création de valeur",
          "Le numérique : agilité ou rigidité ?",
        ],
      },
    ],
  },
  {
    name: "Droit et économie",
    track: "stmg",
    chapters: [
      {
        level: "1re",
        titles: [
          "Qu’est-ce que le droit ?",
          "Comment le droit permet-il de régler un litige ?",
          "Qui peut faire valoir des droits ?",
          "Les droits reconnus aux personnes",
          "Les grandes questions économiques",
          "La création et la répartition des richesses",
          "La coordination entre les agents",
        ],
      },
    ],
  },
  {
    name: "Orientation",
    isOrientation: true,
    chapters: [
      {
        level: "2nde",
        titles: [
          "Choisir ses spécialités ou sa série",
          "Découvrir les filières et les métiers",
          "Méthode et organisation du travail",
        ],
      },
      {
        level: "1re",
        titles: [
          "Parcoursup",
          "Lettre de motivation",
          "Préparer un oral ou un entretien",
          "Méthode et organisation du travail",
        ],
      },
    ],
  },
];
