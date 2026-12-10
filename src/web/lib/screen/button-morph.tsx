import { useLayoutEffect, useRef } from "react";

import { morphFromPressedButton } from "./morph-from-pressed-button";

import "./button-morph.css";

/**
 * Drop `<ButtonMorph />` as the first child of a Base UI dialog popup and the popup grows out of
 * the button that opened it, then folds back into it. Nothing else to wire.
 *
 * It is the popup's visible body: it keeps its border and shadow all the way, and the content only
 * fades in over it, so no text ever moves.
 */
export function ButtonMorph() {
  const surfaceRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => morphFromPressedButton(surfaceRef.current?.parentElement ?? null), []);

  return (
    <span
      aria-hidden="true"
      className="absolute top-0 right-0 bottom-0 left-0 -z-10 rounded-2xl border bg-popover shadow-lg/10 transition-[top,right,bottom,left,border-radius,background-color] duration-400 ease-[cubic-bezier(0.22,1.12,0.36,1)] in-data-ending-style:duration-300 in-data-ending-style:ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none motion-safe:in-data-ending-style:top-(--morph-top,1rem) motion-safe:in-data-ending-style:right-(--morph-right,1rem) motion-safe:in-data-ending-style:bottom-(--morph-bottom,1rem) motion-safe:in-data-ending-style:left-(--morph-left,1rem) motion-safe:in-data-ending-style:rounded-(--morph-radius,1rem) motion-safe:in-data-ending-style:bg-(--morph-color,var(--popover)) motion-safe:in-data-starting-style:top-(--morph-top,1rem) motion-safe:in-data-starting-style:right-(--morph-right,1rem) motion-safe:in-data-starting-style:bottom-(--morph-bottom,1rem) motion-safe:in-data-starting-style:left-(--morph-left,1rem) motion-safe:in-data-starting-style:rounded-(--morph-radius,1rem) motion-safe:in-data-starting-style:bg-(--morph-color,var(--popover))"
      data-morph-surface=""
      ref={surfaceRef}
    />
  );
}
