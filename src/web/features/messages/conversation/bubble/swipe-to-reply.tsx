import { motion, useMotionValue, useTransform } from "motion/react";
import type { ReactNode } from "react";

import { useMediaQuery } from "@/web/lib/hooks/use-media-query";
import { UndoIcon } from "@/web/lib/icons";

// How far the message must be pulled before letting go replies.
const REPLY_DISTANCE = 56;

/** On a touch screen, pulling a message to the right replies to it, like any messenger. */
export function SwipeToReply({ onReply, children }: { onReply?: () => void; children: ReactNode }) {
  const isTouch = useMediaQuery({ pointer: "coarse" });
  const x = useMotionValue(0);
  const iconOpacity = useTransform(x, [8, REPLY_DISTANCE], [0, 1]);

  if (!isTouch || !onReply) {
    return children;
  }

  return (
    <div className="relative">
      <motion.span
        aria-hidden="true"
        className="absolute inset-y-0 start-0 flex items-center text-muted-foreground"
        style={{ opacity: iconOpacity }}
      >
        <UndoIcon className="size-5" />
      </motion.span>
      <motion.div
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragDirectionLock
        dragElastic={{ left: 0, right: 0.5 }}
        dragSnapToOrigin
        onDragEnd={() => {
          if (x.get() >= REPLY_DISTANCE) {
            onReply();
          }
        }}
        style={{ x }}
      >
        {children}
      </motion.div>
    </div>
  );
}
