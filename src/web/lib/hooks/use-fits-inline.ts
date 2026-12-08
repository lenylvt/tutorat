import { useLayoutEffect, useRef, useState } from "react";

/**
 * Whether a row of controls fits its container's width. While it fits, the row is measured;
 * once it does not, its last measured width is kept, so the row comes back only when the
 * container is wide enough again (no flicker between the two layouts).
 */
export function useFitsInline<Container extends HTMLElement, Content extends HTMLElement>() {
  const containerRef = useRef<Container>(null);
  const contentRef = useRef<Content>(null);
  const neededWidth = useRef(0);
  const [isFitting, setIsFitting] = useState(true);

  useLayoutEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    const measure = () => {
      const content = contentRef.current;

      if (content) {
        neededWidth.current = content.scrollWidth;
      }

      setIsFitting(neededWidth.current <= container.clientWidth);
    };

    measure();

    const observer = new ResizeObserver(measure);

    observer.observe(container);

    if (contentRef.current) {
      observer.observe(contentRef.current);
    }

    return () => observer.disconnect();
  }, [isFitting]);

  return { containerRef, contentRef, isFitting };
}
