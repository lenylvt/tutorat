import { RotateCcwIcon } from "@/web/lib/icons";
import type { IconComponent } from "@/web/lib/icons";
import type { ReactNode } from "react";

import { errorMessage } from "@/web/lib/api-call";
import { Button } from "@/web/lib/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/web/lib/ui/empty";
import { Skeleton } from "@/web/lib/ui/skeleton";

/** Rows shaped like the list that is coming, so nothing jumps when it arrives. */
export function LoadingRows({ count = 3, isFlush = false }: { count?: number; isFlush?: boolean }) {
  return (
    <div
      aria-busy="true"
      aria-label="Chargement"
      className={isFlush ? "flex flex-col divide-y" : "flex flex-col gap-3"}
      role="status"
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          className={isFlush ? "flex flex-col gap-2 px-6 py-4" : "flex flex-col gap-2"}
          key={index}
        >
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3.5 w-1/3" />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3 p-1" role="alert">
      <p className="text-destructive-foreground">{errorMessage(error)}</p>
      <Button onClick={onRetry} size="sm" variant="outline">
        <RotateCcwIcon aria-hidden="true" />
        Réessayer
      </Button>
    </div>
  );
}

type EmptyStateProps = {
  icon: IconComponent;
  title: string;
  description: string;
  action?: ReactNode;
};

/** Says what to do next, and offers the action when there is one. */
export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <Empty className="py-8 md:py-10">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  );
}
