import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import { useSession, useViewer } from "@/web/features/session";

import { navGroups } from "./nav-items";

// After the first page and its requests: the chunks must not compete with what is on screen.
const PRELOAD_DELAY_MS = 2000;

/**
 * Shortly after the first page is drawn, loads the code of every menu page (code
 * only, no data), so opening one never waits for its chunk, offline included.
 */
export function usePreloadNavPages() {
  const router = useRouter();
  const viewer = useViewer();
  const { features } = useSession();

  useEffect(() => {
    async function preload() {
      const routes = navGroups(viewer.roles, features)
        .flatMap((group) => group.items)
        .flatMap((item) => router.matchRoutes(String(item.to)))
        .map((match) => router.routesById[match.routeId]);

      try {
        await Promise.all(routes.map(async (route) => router.loadRouteChunk(route)));
      } catch (error) {
        // Offline or mid-deploy: each page still loads its own code when opened.
        console.warn("Menu pages not preloaded.", error);
      }
    }

    const timer = window.setTimeout(() => void preload(), PRELOAD_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [features, router, viewer.roles]);
}
