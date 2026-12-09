import type { ReactNode } from "react";

type ActionRowProps = {
  /** The main action first (one filled button at most), then the secondary ones. */
  children?: ReactNode;
  /** Cancel, close, delete: held apart at the trailing edge, away from the main action. */
  danger?: ReactNode;
};

/** The actions under a block's content, always in the same order and places. */
export function ActionRow({ children, danger }: ActionRowProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 empty:hidden max-sm:*:flex-1">
      {children}
      {danger && (
        <div className="ms-auto flex flex-wrap items-center gap-2 empty:hidden max-sm:ms-0 max-sm:w-full max-sm:*:flex-1">
          {danger}
        </div>
      )}
    </div>
  );
}
