import type { ReactNode } from "react";

import { useDocumentTitle } from "@/web/lib/hooks/use-document-title";

type PageProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
};

/** Every screen: its title (also the tab title), optional actions, then its content. */
export function Page({ title, description, actions, children }: PageProps) {
  useDocumentTitle(title);

  return (
    // Every screen uses the whole width on PC, so no page looks narrower than the next.
    <div className="flex w-full flex-col gap-5 px-4 pt-5 pb-28 lg:px-8 lg:pb-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-semibold text-2xl">{title}</h1>
          {description && <p className="mt-1 text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}
