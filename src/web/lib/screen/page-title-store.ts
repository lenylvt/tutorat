import { useEffect, useSyncExternalStore } from "react";

let currentTitle: string | null = null;
const listeners = new Set<() => void>();

function setTitle(title: string | null) {
  currentTitle = title;

  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

/** Called by `Page`: the breadcrumb ends on the title of the screen being shown. */
export function usePublishPageTitle(title: string) {
  useEffect(() => {
    setTitle(title);

    return () => setTitle(null);
  }, [title]);
}

export function useCurrentPageTitle() {
  return useSyncExternalStore(
    subscribe,
    () => currentTitle,
    () => null,
  );
}
