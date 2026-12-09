import { useSession, useViewer } from "@/web/features/session";
import { useNavTrail } from "@/web/lib/screen/nav-trail-store";

import { navGroups } from "./nav-items";
import { crumbsOf, isTeamTrail } from "./nav-trail";

/** The trail on the team's pages; null elsewhere, so the shell leaves no empty row. */
export function useTeamCrumbs() {
  const viewer = useViewer();
  const { features } = useSession();
  const trail = useNavTrail();
  const groups = navGroups(viewer.roles, features);

  return trail && isTeamTrail(trail, groups) ? crumbsOf(trail, groups) : null;
}
