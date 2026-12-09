const RELOADED_AT_KEY = "tutorat-stale-build-reload";
const MIN_GAP_MS = 10_000;

/**
 * A deploy replaces the hashed chunks, so a page opened before it fails to import the next one.
 * Reload onto the new build, at most once per 10 seconds so a real outage cannot loop.
 */
export function reloadOnStaleBuild() {
  window.addEventListener("vite:preloadError", (event) => {
    const lastReloadAt = Number(sessionStorage.getItem(RELOADED_AT_KEY));

    if (Date.now() - lastReloadAt < MIN_GAP_MS) {
      return;
    }

    event.preventDefault();

    sessionStorage.setItem(RELOADED_AT_KEY, String(Date.now()));

    window.location.reload();
  });
}
