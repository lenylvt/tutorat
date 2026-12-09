import type { ReactNode } from "react";

import { useDocumentTitle } from "@/web/lib/hooks/use-document-title";
import { InfoHint } from "@/web/lib/screen/info-hint";
import { usePublishPageTitle } from "@/web/lib/screen/page-title-store";

type PageProps = {
  title: string;
  /** Facts about what the page shows (whose file, which class). */
  description?: string;
  /** How the page works, behind an info button next to the title. */
  hint?: string;
  actions?: ReactNode;
  children: ReactNode;
};

/** Every screen: its title (also the tab title), optional actions, then its content. */
export function Page({ title, description, hint, actions, children }: PageProps) {
  useDocumentTitle(title);

  usePublishPageTitle(title);

  return (
    // Every screen uses the whole width on PC, so no page looks narrower than the next.
    <div className="flex w-full flex-col gap-5 px-4 pt-5 pb-28 lg:px-8 lg:pb-10 print:p-0">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1">
            <h1 className="font-semibold text-2xl">{title}</h1>
            {hint && <InfoHint>{hint}</InfoHint>}
          </div>
          {description && <p className="mt-1 text-muted-foreground">{description}</p>}
        </div>
        {actions && (
          <div className="flex flex-wrap gap-2 empty:hidden max-sm:w-full max-sm:*:flex-1 print:hidden">
            {actions}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
