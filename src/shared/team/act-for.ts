/** Sent by the team's app while it acts for someone: the API then runs as that person. */
export const ACT_FOR_HEADER = "X-Act-For";

/** The same, for the live WebSocket, which cannot carry headers. */
export const ACT_FOR_QUERY = "actFor";

type ActForRoute = {
  method: string;
  /** API path with `:id` segments. */
  path: string;
  /** Completes "L'équipe a … pour vous", or null to say nothing (uploads in progress, reactions). */
  summary: string | null;
  /** App page to open from the notification, with `:id` taken from the API path. */
  link: string;
};

// Every write a student, tutor or teacher can make, as the person will read it once the team made it.
const ROUTES: ReadonlyArray<ActForRoute> = [
  { method: "PATCH", path: "/api/me/profile", summary: "modifié votre profil", link: "/profil" },
  {
    method: "PUT",
    path: "/api/me/school-profile",
    summary: "modifié votre classe",
    link: "/profil",
  },
  {
    method: "PUT",
    path: "/api/me/teacher-profile",
    summary: "modifié votre profil de prof",
    link: "/profil",
  },
  {
    method: "POST",
    path: "/api/me/become-tutor",
    summary: "vous a inscrit comme tuteur",
    link: "/matieres",
  },
  {
    method: "POST",
    path: "/api/me/stop-tutoring",
    summary: "arrêté votre tutorat",
    link: "/profil",
  },
  {
    method: "PUT",
    path: "/api/me/notification-preferences",
    summary: "modifié vos préférences de notification",
    link: "/profil",
  },
  {
    method: "PUT",
    path: "/api/tutor/chapters",
    summary: "modifié vos chapitres",
    link: "/matieres",
  },
  {
    method: "PUT",
    path: "/api/tutor/availabilities",
    summary: "modifié vos dispos",
    link: "/dispos",
  },
  { method: "POST", path: "/api/tutor/exceptions", summary: "ajouté une absence", link: "/dispos" },
  {
    method: "DELETE",
    path: "/api/tutor/exceptions/:id",
    summary: "retiré une absence",
    link: "/dispos",
  },
  {
    method: "POST",
    path: "/api/requests",
    summary: "envoyé une demande d’aide pour vous",
    link: "/accueil",
  },
  {
    method: "POST",
    path: "/api/requests/:id/cancel",
    summary: "annulé votre demande",
    link: "/demandes/:id",
  },
  {
    method: "POST",
    path: "/api/requests/:id/slots",
    summary: "ajouté des créneaux à votre demande",
    link: "/demandes/:id",
  },
  {
    method: "POST",
    path: "/api/requests/accept",
    summary: "accepté une demande pour vous",
    link: "/seances",
  },
  {
    method: "POST",
    path: "/api/requests/:id/answer",
    summary: "pris une question pour vous",
    link: "/messages",
  },
  {
    method: "POST",
    path: "/api/requests/:id/decline",
    summary: "écarté une demande pour vous",
    link: "/demandes-recues",
  },
  {
    method: "DELETE",
    path: "/api/requests/:id/decline",
    summary: "remis une demande dans vos demandes reçues",
    link: "/demandes-recues",
  },
  {
    method: "POST",
    path: "/api/lessons/cancel-today",
    summary: "annulé vos séances du jour",
    link: "/seances",
  },
  {
    method: "POST",
    path: "/api/lessons/:id/cancel",
    summary: "annulé une séance pour vous",
    link: "/seances/:id",
  },
  {
    method: "POST",
    path: "/api/lessons/:id/rejoin",
    summary: "vous a remis dans une séance",
    link: "/seances/:id",
  },
  {
    method: "POST",
    path: "/api/lessons/:id/contents",
    summary: "publié le contenu d’une séance pour vous",
    link: "/seances/:id",
  },
  {
    method: "PATCH",
    path: "/api/lessons/:id/contents/:id",
    summary: "corrigé une note de séance",
    link: "/seances/:id",
  },
  {
    method: "DELETE",
    path: "/api/lessons/:id/contents/:id",
    summary: "supprimé une note de séance",
    link: "/seances/:id",
  },
  { method: "POST", path: "/api/groups", summary: "créé un groupe pour vous", link: "/groupes" },
  { method: "PUT", path: "/api/groups/:id", summary: "modifié votre groupe", link: "/groupes/:id" },
  {
    method: "POST",
    path: "/api/groups/:id/archive",
    summary: "fermé votre groupe",
    link: "/groupes/:id",
  },
  {
    method: "POST",
    path: "/api/groups/:id/reopen",
    summary: "rouvert votre groupe",
    link: "/groupes/:id",
  },
  {
    method: "POST",
    path: "/api/groups/:id/respond",
    summary: "répondu à une invitation de groupe pour vous",
    link: "/groupes/:id",
  },
  {
    method: "POST",
    path: "/api/groups/:id/files",
    summary: "ajouté des fichiers à votre groupe",
    link: "/groupes/:id",
  },
  {
    method: "POST",
    path: "/api/open-hours",
    summary: "créé des Open Hours pour vous",
    link: "/open-hours",
  },
  {
    method: "POST",
    path: "/api/open-hours/:id/seat",
    summary: "vous a inscrit à des Open Hours",
    link: "/seances/:id",
  },
  {
    method: "DELETE",
    path: "/api/open-hours/:id/seat",
    summary: "vous a désinscrit d’Open Hours",
    link: "/open-hours",
  },
  { method: "POST", path: "/api/files", summary: null, link: "/fichiers" },
  { method: "PUT", path: "/api/files/:id/content", summary: null, link: "/fichiers" },
  {
    method: "POST",
    path: "/api/files/:id/complete",
    summary: "ajouté un fichier à votre bibliothèque",
    link: "/fichiers",
  },
  {
    method: "PATCH",
    path: "/api/files/:id",
    summary: "renommé un de vos fichiers",
    link: "/fichiers",
  },
  {
    method: "DELETE",
    path: "/api/files/:id",
    summary: "supprimé un fichier de votre bibliothèque",
    link: "/fichiers",
  },
  {
    method: "POST",
    path: "/api/conversations/support",
    summary: "ouvert votre fil avec l’équipe",
    link: "/messages",
  },
  {
    method: "POST",
    path: "/api/conversations/direct",
    summary: "ouvert une conversation pour vous",
    link: "/messages",
  },
  {
    method: "DELETE",
    path: "/api/conversations/:id/membership",
    summary: "retiré une conversation de vos messages",
    link: "/messages",
  },
  {
    method: "PUT",
    path: "/api/conversations/:id/messages/:id/reactions/:id",
    summary: null,
    link: "/messages/:id",
  },
  {
    method: "DELETE",
    path: "/api/conversations/:id/messages/:id/reactions/:id",
    summary: null,
    link: "/messages/:id",
  },

  {
    method: "POST",
    path: "/api/chat-requests",
    summary: "envoyé une demande de chat pour vous",
    link: "/messages",
  },
  {
    method: "POST",
    path: "/api/chat-requests/:id/respond",
    summary: "répondu à une demande de chat pour vous",
    link: "/messages",
  },
];

function matchPath(pattern: string, path: string) {
  const expected = pattern.split("/");
  const actual = path.replace(/\/$/, "").split("/");

  if (expected.length !== actual.length) {
    return null;
  }

  const ids: Array<string> = [];

  for (const [index, part] of expected.entries()) {
    const value = actual[index];

    if (value === undefined) {
      return null;
    }

    if (part === ":id") {
      ids.push(value);
    } else if (part !== value) {
      return null;
    }
  }

  return ids;
}

/**
 * The write the team may make for someone, or null when it is not one of theirs to make (signing
 * in, the device's push, consent, the team's own pages…).
 */
export function findActForRoute(method: string, path: string) {
  for (const route of ROUTES) {
    if (route.method !== method) {
      continue;
    }

    const ids = matchPath(route.path, path);

    if (ids !== null) {
      // The page takes the first id of the API path: the request, lesson, group or conversation.
      const firstId = ids[0] ?? "";

      return { summary: route.summary, link: route.link.replace(":id", firstId) };
    }
  }

  return null;
}
