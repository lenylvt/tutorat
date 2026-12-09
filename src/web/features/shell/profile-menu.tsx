import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { ChevronDownIcon, LogOutIcon, UndoIcon, UserIcon } from "@/web/lib/icons";

import { stopActingFor } from "@/web/features/act-for";
import { useSession, useViewer } from "@/web/features/session";
import { authClient } from "@/web/lib/auth-client";
import { toastError } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";
import { Menu, MenuItem, MenuPopup, MenuSeparator, MenuTrigger } from "@/web/lib/ui/menu";

/** The name with the class in grey, "(2N4)": its menu holds the profile and signing out. */
export function ProfileMenu({ variant = "header" }: { variant?: "header" | "sidebar" }) {
  const viewer = useViewer();
  const { actor } = useSession();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const label = viewer.classCode ? `${viewer.name} (${viewer.classCode})` : viewer.name;

  async function leave(action: () => Promise<void>, to: "/connexion" | "/equipe") {
    try {
      await action();

      queryClient.clear();

      await navigate({ to, replace: true });
    } catch (error) {
      toastError(error);
    }
  }

  return (
    <Menu>
      {variant === "sidebar" ? (
        <MenuTrigger
          className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-start outline-none transition-colors hover:bg-black/4 focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-black/7 dark:data-popup-open:bg-white/10 dark:hover:bg-white/6"
          title={label}
        >
          <span className="min-w-0 flex-1 truncate font-medium text-[13px]">
            {viewer.name}
            {viewer.classCode && (
              <span className="font-normal text-muted-foreground"> {viewer.classCode}</span>
            )}
          </span>
          <ChevronDownIcon aria-hidden="true" className="size-3.5 shrink-0 opacity-64" />
        </MenuTrigger>
      ) : (
        <MenuTrigger
          render={<Button className="min-w-0" size="sm" variant="ghost" />}
          title={label}
        >
          <span className="truncate">
            {viewer.name}
            {viewer.classCode && (
              <span className="font-normal text-muted-foreground"> ({viewer.classCode})</span>
            )}
          </span>
          <ChevronDownIcon aria-hidden="true" className="opacity-64" />
        </MenuTrigger>
      )}
      <MenuPopup align="start">
        <MenuItem onClick={() => void navigate({ to: "/profil" })}>
          <UserIcon aria-hidden="true" />
          Profil
        </MenuItem>
        <MenuSeparator />
        {actor !== null ? (
          <MenuItem onClick={() => stopActingFor({ id: viewer.id, name: viewer.name })}>
            <UndoIcon aria-hidden="true" />
            Revenir à mon compte
          </MenuItem>
        ) : (
          <MenuItem
            onClick={() =>
              void leave(async () => {
                await authClient.signOut();
              }, "/connexion")
            }
          >
            <LogOutIcon aria-hidden="true" />
            Se déconnecter
          </MenuItem>
        )}
      </MenuPopup>
    </Menu>
  );
}
