import { useEffect } from "react";

/** Paints html and body grey: Safari 26 tints its bars from the body, and html paints past its edges. */
export function ChromeColor() {
  useEffect(() => {
    const surfaces = [document.documentElement, document.body];

    for (const surface of surfaces) {
      surface.style.backgroundColor = "var(--muted-solid)";
    }

    return () => {
      for (const surface of surfaces) {
        surface.style.backgroundColor = "";
      }
    };
  }, []);

  return null;
}
