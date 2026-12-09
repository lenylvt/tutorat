import type { ActForTarget } from "@/web/lib/act-for-target";
import { writeActForTarget } from "@/web/lib/act-for-target";

// A full reload, not a navigation: every query, the live channel and the shell must restart as
// the other person, and nothing of one account may linger on the other's screens.
function reloadAt(path: string) {
  window.location.assign(path);
}

/** Opens the app as this person, on their home or one of their pages: everything is done for them. */
export function startActingFor(target: ActForTarget, path = "/accueil") {
  writeActForTarget(target);

  reloadAt(path);
}

/** Back to the team member's own account, on the person's file. */
export function stopActingFor(target: ActForTarget) {
  writeActForTarget(null);

  reloadAt(`/equipe/personnes/${encodeURIComponent(target.id)}`);
}
