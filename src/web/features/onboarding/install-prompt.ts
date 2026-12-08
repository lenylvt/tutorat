import { useSyncExternalStore } from "react";

declare global {
  /** Chrome's offer to install the app, which TypeScript's DOM types do not include yet. */
  interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
  }

  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
}

let offer: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function setOffer(next: BeforeInstallPromptEvent | null) {
  offer = next;

  for (const listener of listeners) {
    listener();
  }
}

/**
 * Keeps Chrome's install offer for the install step. Called at start-up: Chrome fires it once,
 * often before the onboarding page has loaded.
 */
export function captureInstallPrompt() {
  window.addEventListener("beforeinstallprompt", (event) => {
    // Chrome would show its own banner; the install step shows a button where it is useful.
    event.preventDefault();

    setOffer(event);
  });

  window.addEventListener("appinstalled", () => setOffer(null));
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

/** Where the browser can install the app in one tap (Chrome on Android, Edge, desktop Chrome). */
export function useInstallPrompt() {
  const current = useSyncExternalStore(
    subscribe,
    () => offer,
    () => null,
  );

  async function install() {
    if (!current) {
      return false;
    }

    // An offer can be shown once: whatever the answer, the next one comes as a new event.
    setOffer(null);

    await current.prompt();

    return (await current.userChoice).outcome === "accepted";
  }

  return { canInstall: current !== null, install };
}
