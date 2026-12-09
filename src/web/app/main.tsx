import "./styles.css";

import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import { MotionConfig } from "motion/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { captureInstallPrompt } from "../features/onboarding/install-prompt";
import { listenForOpenLink } from "../features/push/listen-for-open-link";
import { forgetPreviousAccount } from "../features/session/forget-previous-account";
import { RouteError } from "../features/shell/route-error";
import { applySystemTheme } from "../lib/theme";
import { createQueryClient } from "./create-query-client";
import { persistQueryCache } from "./persist-query-cache";
import { registerServiceWorker } from "./register-service-worker";
import { reloadOnStaleBuild } from "./reload-on-stale-build";
import { ToastProvider } from "../lib/ui/toast";
import { routeTree } from "../route-tree.gen";

reloadOnStaleBuild();

applySystemTheme();

captureInstallPrompt();

const queryClient = createQueryClient();

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultErrorComponent: RouteError,
  // Hovering or touching a link loads the page's code and starts its requests before the click.
  defaultPreload: "intent",
  // TanStack Query decides when data is fresh, not the router's own preload cache.
  defaultPreloadStaleTime: 0,
});

listenForOpenLink((href) => void router.navigate({ href }));

void registerServiceWorker();

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

const root = document.getElementById("root");

if (!root) {
  throw new Error("Missing #root element");
}

// The saved copy goes back in before the first render (a few milliseconds from IndexedDB), so the
// session check and the first page draw from it instead of waiting for the network.
await persistQueryCache(queryClient);

forgetPreviousAccount(queryClient);

createRoot(root).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <ToastProvider position="top-center">
          <RouterProvider router={router} />
        </ToastProvider>
      </QueryClientProvider>
    </MotionConfig>
  </StrictMode>,
);
