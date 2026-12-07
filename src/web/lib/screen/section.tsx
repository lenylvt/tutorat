import type { ReactNode } from "react";

import { cn } from "@/web/lib/cn";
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
  description?: string;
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
  action,
  isFlush = false,
  className,
  children,
}: SectionProps) {
  return (
    <CardFrame className={className}>
      <CardFrameHeader>
        <CardFrameTitle>{title}</CardFrameTitle>
        {description && <CardFrameDescription>{description}</CardFrameDescription>}
        {action && <CardFrameAction>{action}</CardFrameAction>}
      </CardFrameHeader>
      <Card>
        <CardPanel className={cn(isFlush && "flex flex-col divide-y p-0")}>{children}</CardPanel>
      </Card>
    </CardFrame>
  );
}
