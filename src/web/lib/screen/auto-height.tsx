import { motion } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { spring } from "@/web/lib/springs";

/** Eases its own height to its content's, so a card grows or shrinks instead of jumping. */
export function AutoHeight({ children }: { children: ReactNode }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");

  useLayoutEffect(() => {
    const content = contentRef.current;

    if (!content) {
      return;
    }

    const observer = new ResizeObserver(() => setHeight(content.offsetHeight));

    observer.observe(content);

    return () => observer.disconnect();
  }, []);

  return (
    <motion.div
      animate={{ height }}
      className="overflow-hidden"
      initial={false}
      transition={spring.slow}
    >
      <div ref={contentRef}>{children}</div>
    </motion.div>
  );
}
