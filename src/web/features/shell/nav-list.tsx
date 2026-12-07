import { Link } from "@tanstack/react-router";

import { useSession, useViewer } from "@/web/features/session";

import { navGroups } from "./nav-items";

// Home pages match exactly; a section stays lit on its sub-pages.
const EXACT_PATHS = new Set(["/accueil", "/equipe"]);

export function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const viewer = useViewer();
  const { features } = useSession();

  return (
    <nav aria-label="Navigation" className="flex flex-col gap-4">
      {navGroups(viewer.roles, features).map((group) => (
        <div className="flex flex-col gap-0.5" key={group.label ?? "main"}>
          {group.label && (
            <p className="px-3 pb-1 font-medium text-muted-foreground text-xs">{group.label}</p>
          )}
          {group.items.map((item) => (
            <Link
              activeOptions={{ exact: EXACT_PATHS.has(item.to) }}
              className="flex min-h-10 items-center gap-3 rounded-lg px-3 text-foreground transition-colors hover:bg-black/4 focus-visible:outline-2 focus-visible:outline-ring data-[status=active]:bg-black/7 data-[status=active]:font-medium dark:data-[status=active]:bg-white/10 dark:hover:bg-white/6"
              key={item.to}
              onClick={onNavigate}
              to={item.to}
            >
              <item.icon aria-hidden="true" className="size-4.5 shrink-0 text-muted-foreground" />
              {item.label}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}
