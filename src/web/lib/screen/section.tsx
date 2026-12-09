import type { ReactNode } from "react";

import { cn } from "@/web/lib/cn";
import { InfoHint } from "@/web/lib/screen/info-hint";
import {
  Card,
  CardFrame,
  CardFrameAction,
  CardFrameDescription,
  CardFrameHeader,
  CardFrameTitle,
  CardPanel,
} from "@/web/lib/ui/card";

type SectionProps = {
  title: string;
  /** Facts about what the block shows (a period, a count). */
  description?: string;
  /** How the block works, behind an info button next to the title. */
  hint?: string;
  action?: ReactNode;
  /** Lists sit flush in the card, rows separated by lines. */
  isFlush?: boolean;
  className?: string;
  children: ReactNode;
};

/** A titled block of a screen: the coss CardFrame with its card inside. */
export function Section({
  title,
  description,
  hint,
  action,
  isFlush = false,
  className,
  children,
}: SectionProps) {
  return (
    <CardFrame className={className}>
      <CardFrameHeader>
        <CardFrameTitle className="flex items-center gap-1">
          {title}
          {hint && <InfoHint>{hint}</InfoHint>}
        </CardFrameTitle>
        {description && <CardFrameDescription>{description}</CardFrameDescription>}
        {action && <CardFrameAction>{action}</CardFrameAction>}
      </CardFrameHeader>
      <Card>
        <CardPanel
          className={cn(
            // A lone button fills its block, like every main action.
            "[&>a[data-slot=button]]:w-full [&>button]:w-full",
            isFlush && "flex flex-col divide-y p-0",
          )}
        >
          {children}
        </CardPanel>
      </Card>
    </CardFrame>
  );
}
