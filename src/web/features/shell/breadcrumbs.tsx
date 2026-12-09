import { Link, useRouterState } from "@tanstack/react-router";
import { Fragment } from "react";

import { useSession, useViewer } from "@/web/features/session";
import { useCurrentPageTitle } from "@/web/lib/screen/page-title-store";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/web/lib/ui/breadcrumb";

import { crumbsForPath } from "./crumbs-for-path";
import { navGroups } from "./nav-items";

/** Where the screen sits in the menu, with a link back to its section. */
export function Breadcrumbs() {
  const viewer = useViewer();
  const { features } = useSession();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const pageTitle = useCurrentPageTitle();

  const crumbs = crumbsForPath(
    pathname,
    navGroups(viewer.roles, features),
    pageTitle,
    viewer.roles,
  );

  const last = crumbs.length - 1;

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap gap-1.5 text-[13px] sm:gap-1.5">
        {crumbs.map((crumb, index) => (
          <Fragment key={`${crumb.label}-${index}`}>
            {index > 0 && <BreadcrumbSeparator className="[&>svg]:size-3.5" />}
            <BreadcrumbItem className="min-w-0">
              {index === last ? (
                <BreadcrumbPage className="truncate font-medium">{crumb.label}</BreadcrumbPage>
              ) : crumb.to ? (
                <BreadcrumbLink className="truncate" render={<Link to={crumb.to} />}>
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
