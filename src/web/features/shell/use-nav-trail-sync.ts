import { useRouterState } from "@tanstack/react-router";
import { useLayoutEffect } from "react";

import { useSession, useViewer } from "@/web/features/session";
import { currentTrail, setCurrentTrail, storedTrailFor } from "@/web/lib/screen/nav-trail-store";
import { useCurrentPageTitle } from "@/web/lib/screen/page-title-store";

import { navGroups } from "./nav-items";
import { nextTrail, withTitle } from "./nav-trail";

/** Follows every navigation: the trail the menu and the breadcrumb read. Mounted once, in the shell. */
export function useNavTrailSync() {
  const viewer = useViewer();
  const { features } = useSession();
  const location = useRouterState({ select: (state) => state.location });
  const pageTitle = useCurrentPageTitle();
  const historyKey = location.state.__TSR_key ?? location.href;
  const { pathname, href } = location;

  // Before paint, so the menu never lights the wrong entry for a frame.
  useLayoutEffect(() => {
    const groups = navGroups(viewer.roles, features);

    setCurrentTrail(
      historyKey,
      storedTrailFor(historyKey) ??
        nextTrail(currentTrail(), { pathname, href }, groups, viewer.roles),
    );
  }, [historyKey, pathname, href, viewer.roles, features]);

  useLayoutEffect(() => {
    const trail = currentTrail();

    if (trail && pageTitle) {
      const titled = withTitle(trail, pathname, pageTitle);

      if (titled !== trail) {
        setCurrentTrail(historyKey, titled);
      }
    }
  }, [historyKey, pathname, pageTitle]);
}
