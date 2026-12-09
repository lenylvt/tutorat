import { Link, useRouterState } from "@tanstack/react-router";

import { useSession, useViewer } from "@/web/features/session";
import { cn } from "@/web/lib/cn";
import { ChevronDownIcon } from "@/web/lib/icons";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/web/lib/ui/collapsible";

import { useCollapsedGroups } from "./nav-collapsed-groups";
import type { NavItem } from "./nav-items";
import { navGroups } from "./nav-items";

// Home pages match exactly; a section stays lit on its sub-pages.
const EXACT_PATHS = new Set(["/accueil", "/equipe"]);

function isActivePath(pathname: string, item: NavItem) {
  const to = String(item.to);

  return EXACT_PATHS.has(to) ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);
}

type NavListProps = {
  onNavigate?: () => void;
  /** "compact" is the PC sidebar; "touch" keeps 44px rows for the phone sheet. */
  density?: "compact" | "touch";
};

export function NavList({ onNavigate, density = "compact" }: NavListProps) {
  const viewer = useViewer();
  const { features } = useSession();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { collapsed, toggle } = useCollapsedGroups();
  const isCompact = density === "compact";

  return (
    <nav aria-label="Navigation" className="flex flex-col gap-3">
      {navGroups(viewer.roles, features).map((group) => {
        const hasActiveItem = group.items.some((item) => isActivePath(pathname, item));
        // A folded group still opens onto the page you are on, so the lit row is never hidden.
        const isOpen = group.label === null || !collapsed.has(group.label) || hasActiveItem;

        const items = (
          <div className="flex flex-col gap-px">
            {group.items.map((item) => (
              <Link
                activeOptions={{ exact: EXACT_PATHS.has(item.to) }}
                className={cn(
                  "group/nav flex items-center gap-2.5 rounded-md px-2.5 text-[13px] text-muted-foreground outline-none transition-colors hover:bg-black/4 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[status=active]:bg-black/7 data-[status=active]:font-medium data-[status=active]:text-foreground dark:data-[status=active]:bg-white/10 dark:hover:bg-white/6",
                  isCompact ? "h-8" : "min-h-11",
                )}
                key={item.to}
                onClick={onNavigate}
                to={item.to}
              >
                <item.icon
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground group-data-[status=active]/nav:text-foreground"
                />
                <span className="truncate">{item.label}</span>
              </Link>
            ))}
          </div>
        );

        if (group.label === null) {
          return <div key="main">{items}</div>;
        }

        const { label } = group;

        return (
          <Collapsible
            key={label}
            onOpenChange={() => {
              if (!hasActiveItem) {
                toggle(label);
              }
            }}
            open={isOpen}
          >
            <CollapsibleTrigger
              className={cn(
                "group/label flex w-full items-center gap-1 rounded-md px-2.5 text-muted-foreground text-xs outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                isCompact ? "h-7" : "h-9",
              )}
            >
              {label}
              <ChevronDownIcon
                aria-hidden="true"
                className="size-3 -rotate-90 opacity-0 transition-[transform,opacity] group-hover/label:opacity-100 group-focus-visible/label:opacity-100 group-data-panel-open/label:rotate-0 group-data-panel-open/label:opacity-0 group-data-panel-open/label:group-hover/label:opacity-100"
              />
            </CollapsibleTrigger>
            <CollapsiblePanel>{items}</CollapsiblePanel>
          </Collapsible>
        );
      })}
    </nav>
  );
}
