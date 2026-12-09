import "./styles.css";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import { MotionConfig } from "motion/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { captureInstallPrompt } from "../features/onboarding/install-prompt";
import { listenForOpenLink } from "../features/push/listen-for-open-link";
import { RouteError } from "../features/shell/route-error";
import { applySystemTheme } from "../lib/theme";
import { registerServiceWorker } from "./register-service-worker";
import { reloadOnStaleBuild } from "./reload-on-stale-build";
import { ToastProvider } from "../lib/ui/toast";
import { routeTree } from "../route-tree.gen";

reloadOnStaleBuild();

applySystemTheme();

captureInstallPrompt();

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultErrorComponent: RouteError,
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
