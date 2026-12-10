import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { cn } from "@/web/lib/cn";
import { useMediaQuery } from "@/web/lib/hooks/use-media-query";
import type { IconComponent } from "@/web/lib/icons";
import { spring } from "@/web/lib/springs";

export type RowAction = {
  label: string;
  /** The short word under the icon once the row is swiped open. */
  shortLabel: string;
  icon: IconComponent;
  isDestructive?: boolean;
  onSelect: () => void;
};

// Matches w-20 on each action.
const ACTION_WIDTH = 80;
const FLICK_VELOCITY = 400;

/**
 * On a touch screen, swiping the row to the left uncovers its actions; a tap anywhere else puts it
 * back. Mouse and keyboard reach the same actions from the row's menu.
 */
export function SwipeableRow({
  actions,
  children,
}: {
  actions: ReadonlyArray<RowAction>;
  children: ReactNode;
}) {
  const isTouch = useMediaQuery({ pointer: "coarse" });
  const isReducedMotion = useReducedMotion();
  const x = useMotionValue(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const hasDraggedRef = useRef(false);
  const [isOpen, setOpen] = useState(false);
  const width = actions.length * ACTION_WIDTH;
  const canSwipe = isTouch && actions.length > 0;

  function settle(open: boolean) {
    setOpen(open);

    void animate(x, open ? -width : 0, isReducedMotion ? { duration: 0 } : spring.moderate);
  }

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function closeOnOutsidePress(event: PointerEvent) {
      if (rootRef.current && !event.composedPath().includes(rootRef.current)) {
        setOpen(false);

        void animate(x, 0, spring.moderate);
      }
    }

    document.addEventListener("pointerdown", closeOnOutsidePress);

    return () => document.removeEventListener("pointerdown", closeOnOutsidePress);
  }, [isOpen, x]);

  if (!canSwipe) {
    return children;
  }

  return (
    <div className="relative overflow-hidden" ref={rootRef}>
      <div className="absolute inset-y-0 end-0 flex" inert={!isOpen}>
        {actions.map((action) => (
          <button
            aria-label={action.label}
            className={cn(
              "flex w-20 flex-col items-center justify-center gap-1 text-xs",
              action.isDestructive ? "bg-destructive text-white" : "bg-muted text-foreground",
            )}
            key={action.label}
            onClick={() => {
              settle(false);

              action.onSelect();
            }}
            type="button"
          >
            <action.icon aria-hidden="true" className="size-5" />
            {action.shortLabel}
          </button>
        ))}
      </div>
      <motion.div
        className="relative bg-card"
        drag="x"
        dragConstraints={{ left: -width, right: 0 }}
        dragDirectionLock
        dragElastic={0.05}
        dragMomentum={false}
        // A swipe ends with a click on the link under the finger: swallow that one.
        onClickCapture={(event) => {
          if (hasDraggedRef.current || isOpen) {
            event.preventDefault();

            event.stopPropagation();

            if (!hasDraggedRef.current) {
              settle(false);
            }
          }
        }}
        onDragEnd={(_event, info) =>
          settle(x.get() < -width / 2 || info.velocity.x < -FLICK_VELOCITY)
        }
        onDragStart={() => {
          hasDraggedRef.current = true;
        }}
        onPointerDownCapture={() => {
          hasDraggedRef.current = false;
        }}
        style={{ x }}
      >
        {children}
      </motion.div>
    </div>
  );
}
