import { Link } from "@tanstack/react-router";

import { useSession, useViewer } from "@/web/features/session";
import { cn } from "@/web/lib/cn";
import { useNavTrail } from "@/web/lib/screen/nav-trail-store";
import { ChevronDownIcon } from "@/web/lib/icons";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/web/lib/ui/collapsible";

import { useCollapsedGroups } from "./nav-collapsed-groups";
import { navGroups } from "./nav-items";

type NavListProps = {
  onNavigate?: () => void;
  /** "compact" is the PC sidebar; "touch" keeps 44px rows for the phone sheet. */
  density?: "compact" | "touch";
};

export function NavList({ onNavigate, density = "compact" }: NavListProps) {
  const viewer = useViewer();
  const { features } = useSession();
  // The entry the screen was opened from stays lit: a conversation opened from "Échanges" is not
  // a page of "Messages".
  const activeEntry = useNavTrail()?.entryTo ?? null;
  const { collapsed, toggle } = useCollapsedGroups();
  const isCompact = density === "compact";

  return (
    <nav aria-label="Navigation" className="flex flex-col gap-3">
      {navGroups(viewer.roles, features).map((group) => {
        const hasActiveItem = group.items.some((item) => String(item.to) === activeEntry);
        // A folded group still opens onto the page you are on, so the lit row is never hidden.
        const isOpen = group.label === null || !collapsed.has(group.label) || hasActiveItem;

        const items = (
          <div className="flex flex-col gap-px">
            {group.items.map((item) => (
              <Link
                // The router lights a link on its own sub-paths; exact, so only the trail decides.
                activeOptions={{ exact: true, includeSearch: false }}
                data-current={String(item.to) === activeEntry}
                className={cn(
                  "group/nav flex items-center gap-2.5 rounded-md px-2.5 text-sm text-muted-foreground outline-none transition-colors hover:bg-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[current=true]:bg-selected data-[current=true]:font-medium data-[current=true]:text-foreground",
                  isCompact ? "h-8" : "min-h-11",
                )}
                key={item.to}
                onClick={onNavigate}
                to={item.to}
              >
                <item.icon
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground group-data-[current=true]/nav:text-foreground"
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
