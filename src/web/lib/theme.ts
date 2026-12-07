import { useSyncExternalStore } from "react";

const DARK_QUERY = "(prefers-color-scheme: dark)";

function systemTheme() {
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

export type Theme = ReturnType<typeof systemTheme>;

function subscribe(onChange: () => void) {
  const media = window.matchMedia(DARK_QUERY);

  media.addEventListener("change", onChange);

  return () => media.removeEventListener("change", onChange);
}

function applyThemeClass() {
  document.documentElement.classList.toggle("dark", systemTheme() === "dark");
}

/** Puts the `.dark` class (read by Constella tokens) on <html>, following the system. Call once at startup. */
export function applySystemTheme() {
  applyThemeClass();

  subscribe(applyThemeClass);
}

/** The current theme, for components that need it in JS (the toaster). */
export function useTheme() {
  return useSyncExternalStore<Theme>(subscribe, systemTheme, () => "light");
}
