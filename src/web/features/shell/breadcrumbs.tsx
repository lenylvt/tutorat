import { useRouter } from "@tanstack/react-router";
import { Fragment } from "react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/web/lib/ui/breadcrumb";

import { useTeamCrumbs } from "./use-team-crumbs";

/** Where the screen sits: the team's menu entry it was opened from, then each screen since. */
export function Breadcrumbs() {
  const router = useRouter();
  const crumbs = useTeamCrumbs();

  if (!crumbs || crumbs.length === 0) {
    return null;
  }

  const last = crumbs.length - 1;

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap gap-1.5 text-sm sm:gap-1.5">
        {crumbs.map((crumb, index) => (
          <Fragment key={`${crumb.label}-${index}`}>
            {index > 0 && <BreadcrumbSeparator className="[&>svg]:size-3.5" />}
            <BreadcrumbItem className="min-w-0">
              {index === last ? (
                <BreadcrumbPage className="truncate font-medium">{crumb.label}</BreadcrumbPage>
              ) : crumb.href ? (
                <BreadcrumbLink
                  className="truncate"
                  href={crumb.href}
                  onClick={(event) => {
                    // A plain click stays in the app; with a modifier the browser opens a tab.
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                      return;
                    }

                    event.preventDefault();

                    void router.navigate({ href: crumb.href ?? undefined });
                  }}
                >
                  {crumb.label}
                </BreadcrumbLink>
              ) : (
                <span className="truncate">{crumb.label}</span>
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
