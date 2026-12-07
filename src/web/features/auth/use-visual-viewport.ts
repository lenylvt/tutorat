import { useEffect, useState } from "react";

function readViewport() {
  const viewport = window.visualViewport;

  return { height: viewport?.height ?? window.innerHeight, offsetTop: viewport?.offsetTop ?? 0 };
}

/**
 * The part of the page the keyboard leaves visible. iOS Safari keeps the layout viewport
 * full height under the keyboard and pans instead, so a screen that must centre itself
 * above the keyboard sizes itself from this, not from 100dvh.
 */
export function useVisualViewport() {
  const [viewport, setViewport] = useState(readViewport);

  useEffect(() => {
    const visualViewport = window.visualViewport;

    if (!visualViewport) {
      return;
    }

    const update = () => setViewport(readViewport());

    visualViewport.addEventListener("resize", update);

    visualViewport.addEventListener("scroll", update);

    return () => {
      visualViewport.removeEventListener("resize", update);

      visualViewport.removeEventListener("scroll", update);
    };
  }, []);

  return viewport;
}
