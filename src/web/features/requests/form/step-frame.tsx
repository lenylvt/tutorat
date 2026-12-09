import { ArrowLeftIcon } from "@/web/lib/icons";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { cn } from "@/web/lib/cn";
import { AutoHeight } from "@/web/lib/screen/auto-height";
import { spring } from "@/web/lib/springs";
import { Button } from "@/web/lib/ui/button";
import { Card, CardFrame, CardFrameFooter, CardPanel } from "@/web/lib/ui/card";

type Step = { key: string; label: string };

type StepFrameProps = {
  steps: ReadonlyArray<Step>;
  current: number;
  /** 1 when moving forward, -1 when going back: the next step slides in from that side. */
  direction: 1 | -1;
  title: string;
  description: string;
  onBack: () => void;
  /** Reopens a step already done, from the step list. */
  onStepSelect: (index: number) => void;
  /** Next, or the final submit on the last step. */
  next: ReactNode;
  children: ReactNode;
};

// A short travel with a fade, never a full-width slide: the eye follows without being dragged.
const SLIDE = {
  enter: (direction: number) => ({ x: direction * 24, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (direction: number) => ({
    x: direction * -24,
    opacity: 0,
    transition: spring.moderate.exit,
  }),
};

function StepBody({
  title,
  description,
  position,
  shouldFocus,
  children,
}: {
  title: string;
  description: string;
  position: string;
  shouldFocus: boolean;
  children: ReactNode;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // After Next or Back, focus lands on the new step's title so keyboard and screen reader
  // users start reading where the screen changed; never on the first visit.
  useEffect(() => {
    if (shouldFocus) {
      headingRef.current?.focus();
    }
  }, [shouldFocus]);

  return (
    <div className="flex flex-col gap-5 p-1">
      <div className="flex flex-col gap-1">
        <p className="text-muted-foreground text-sm tabular-nums lg:hidden">{position}</p>
        <h2 className="font-semibold text-lg outline-none" ref={headingRef} tabIndex={-1}>
          {title}
        </h2>
        <p className="text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}

/** A form split into steps: one step in a card, Back and Next under it, the step list beside it. */
export function StepFrame({
  steps,
  current,
  direction,
  title,
  description,
  onBack,
  onStepSelect,
  next,
  children,
}: StepFrameProps) {
  const [firstStep] = useState(current);
  const [hasMoved, setMoved] = useState(false);

  // Once the person has moved, every later step (the first one too, on Back) takes the focus.
  if (!hasMoved && current !== firstStep) {
    setMoved(true);
  }

  const step = steps[current];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_14rem]">
      <CardFrame>
        <Card>
          <CardPanel className="p-5">
            <AutoHeight>
              <AnimatePresence custom={direction} initial={false} mode="wait">
                <motion.div
                  animate="center"
                  custom={direction}
                  exit="exit"
                  initial="enter"
                  key={step?.key}
                  transition={spring.moderate}
                  variants={SLIDE}
                >
                  <StepBody
                    description={description}
                    position={`Étape ${current + 1} sur ${steps.length} · ${step?.label ?? ""}`}
                    shouldFocus={hasMoved}
                    title={title}
                  >
                    {children}
                  </StepBody>
                </motion.div>
              </AnimatePresence>
            </AutoHeight>
          </CardPanel>
        </Card>
        <CardFrameFooter className="flex items-center gap-2">
          {current > 0 && (
            <Button onClick={onBack} type="button" variant="ghost">
              <ArrowLeftIcon aria-hidden="true" />
              Retour
            </Button>
          )}
          <div className="ms-auto max-sm:flex-1 max-sm:*:w-full">{next}</div>
        </CardFrameFooter>
      </CardFrame>
      <nav aria-label="Étapes" className="hidden lg:block">
        <ol className="flex flex-col gap-1">
          {steps.map((candidate, index) => {
            const isCurrent = index === current;
            const isDone = index < current;

            const dot = (
              <span
                aria-hidden="true"
                className={cn(
                  "size-2 shrink-0 rounded-full border border-foreground",
                  isCurrent && "bg-foreground",
                  !isCurrent && !isDone && "border-muted-foreground",
                )}
              />
            );

            return (
              <li key={candidate.key}>
                {isDone ? (
                  <button
                    className="flex min-h-9 w-full items-center gap-3 rounded-lg px-2 text-start text-muted-foreground hover:bg-black/4 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring dark:hover:bg-white/6"
                    onClick={() => onStepSelect(index)}
                    type="button"
                  >
                    {dot}
                    {candidate.label}
                  </button>
                ) : (
                  <span
                    aria-current={isCurrent ? "step" : undefined}
                    className={cn(
                      "flex min-h-9 items-center gap-3 px-2",
                      isCurrent ? "font-medium text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {dot}
                    {candidate.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}
