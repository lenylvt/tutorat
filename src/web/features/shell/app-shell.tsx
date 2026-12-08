import { Outlet } from "@tanstack/react-router";
import { EyeIcon, ShieldAlertIcon } from "@/web/lib/icons";

import { useLiveUpdates } from "@/web/features/live";
import { usePushSync } from "@/web/features/push";
import { useSession, useViewer } from "@/web/features/session";
import { formatShortDay } from "@/web/lib/format";
import { Alert, AlertDescription, AlertTitle } from "@/web/lib/ui/alert";

import { ChromeColor } from "./chrome-color";
import { HistoryButtons } from "./history-buttons";
import { NavDrawer } from "./nav-drawer";
import { NavList } from "./nav-list";
import { NotificationsDrawer } from "./notifications-drawer";
import { ProfileMenu } from "./profile-menu";

function Banners() {
  const viewer = useViewer();
  const { impersonatedBy } = useSession();

  if (!viewer.suspension && !impersonatedBy) {
    return null;
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 pt-4 print:hidden">
      {impersonatedBy && (
        <Alert variant="info">
          <EyeIcon aria-hidden="true" />
          <AlertTitle>Vous voyez le site comme {viewer.name}</AlertTitle>
          <AlertDescription>Revenez à votre compte depuis le menu en haut.</AlertDescription>
        </Alert>
      )}
      {viewer.suspension && (
        <Alert variant="warning">
          <ShieldAlertIcon aria-hidden="true" />
          <AlertTitle>
            {viewer.suspension.kind === "blocked" ? "Compte bloqué" : "Compte suspendu"}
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

  return (
    <div className="flex min-h-dvh bg-muted-solid print:min-h-0 print:bg-background">
      <ChromeColor />
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 overflow-y-auto px-3 pt-4 pb-6 lg:block print:hidden">
        <p className="px-3 pb-4 font-semibold">Tutorat</p>
        <NavList />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="pt-[env(safe-area-inset-top)] print:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-2 py-1.5">
            <div className="flex min-w-0 items-center gap-1">
              <HistoryButtons />
              <ProfileMenu />
            </div>
            <NotificationsDrawer />
          </div>
        </header>
        <main className="flex flex-1 flex-col rounded-t-3xl border-t bg-background pb-[env(safe-area-inset-bottom)] lg:me-2 lg:rounded-t-2xl lg:border-x print:m-0 print:rounded-none print:border-0">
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
