import { Outlet } from "@tanstack/react-router";
import { ShieldAlertIcon } from "@/web/lib/icons";

import { ActForBanner } from "@/web/features/act-for";
import { useLiveUpdates } from "@/web/features/live";
import { usePushSync } from "@/web/features/push";
import { useSession, useViewer } from "@/web/features/session";
import { formatShortDay } from "@/web/lib/format";
import { Alert, AlertDescription, AlertTitle } from "@/web/lib/ui/alert";

import { ChromeColor } from "./chrome-color";
import { Breadcrumbs } from "./breadcrumbs";
import { NavDrawer } from "./nav-drawer";
import { NavList } from "./nav-list";
import { NotificationsDrawer } from "./notifications-drawer";
import { ProfileMenu } from "./profile-menu";
import { useNavTrailSync } from "./use-nav-trail-sync";
import { usePreloadNavPages } from "./use-preload-nav-pages";
import { useTeamCrumbs } from "./use-team-crumbs";

function Banners() {
  const viewer = useViewer();
  const { actor } = useSession();

  if (!viewer.suspension && actor === null) {
    return null;
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 pt-4 print:hidden">
      <ActForBanner />
      {viewer.suspension && (
        <Alert variant="warning">
          <ShieldAlertIcon aria-hidden="true" />
          <AlertTitle>
            Compte suspendu
            {viewer.suspension.endsOn &&
              ` jusqu’au ${formatShortDay(viewer.suspension.endsOn)} inclus`}
          </AlertTitle>
          <AlertDescription>{viewer.suspension.messageToUser}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

/**
 * Grey frame with a small flat header reaching into the status bar, the page in a white card with
 * rounded top corners. Phones navigate from the round button at the bottom; PCs from a fixed sidebar.
 */
export function AppShell() {
  useLiveUpdates();

  usePushSync();

  useNavTrailSync();

  usePreloadNavPages();

  const hasCrumbs = useTeamCrumbs() !== null;

  return (
    <div className="flex min-h-dvh bg-muted-solid print:min-h-0 print:bg-background">
      <ChromeColor />
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-2 px-2 pt-3 pb-3 lg:flex print:hidden">
        <div className="flex items-center gap-1">
          <ProfileMenu variant="sidebar" />
          <NotificationsDrawer />
        </div>
        <div className="-me-1 min-h-0 flex-1 overflow-y-auto pe-1 pt-1">
          <NavList />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        {/* In the installed app the header clears Safari's blur under the status bar. */}
        <header className="pt-[env(safe-area-inset-top)] standalone:pt-[calc(env(safe-area-inset-top)+--spacing(2))] print:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-2 py-1.5">
            <div className="flex min-w-0 items-center gap-1">
              <div className="lg:hidden">
                <ProfileMenu />
              </div>
              <div className="hidden min-w-0 ps-2 lg:block">
                <Breadcrumbs />
              </div>
            </div>
            <div className="lg:hidden">
              <NotificationsDrawer />
            </div>
          </div>
        </header>
        <main className="flex flex-1 flex-col rounded-t-3xl border-t bg-background pb-[env(safe-area-inset-bottom)] lg:me-2 lg:rounded-t-2xl lg:border-x print:m-0 print:rounded-none print:border-0">
          {hasCrumbs && (
            <div className="px-4 pt-3 lg:hidden print:hidden">
              <Breadcrumbs />
            </div>
          )}
          <Banners />
          <Outlet />
        </main>
      </div>
      {/* Its button is fixed, so the wrapper hides it on paper without moving anything on screen. */}
      <div className="print:hidden">
        <NavDrawer />
      </div>
    </div>
  );
}
