export type InstallPlatform = "ios" | "android" | "other";

/** Which install guide to open first; the person can still switch to the other one. */
export function detectInstallPlatform(userAgent: string) {
  if (
    /iphone|ipad|ipod/i.test(userAgent) ||
    (/macintosh/i.test(userAgent) && navigator.maxTouchPoints > 1)
  ) {
    return "ios" satisfies InstallPlatform;
  }

  return /android/i.test(userAgent)
    ? ("android" satisfies InstallPlatform)
    : ("other" satisfies InstallPlatform);
}

/** True when the site already runs as the installed app. */
export function isRunningInstalled() {
  return window.matchMedia("(display-mode: standalone)").matches;
}
