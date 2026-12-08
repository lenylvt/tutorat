import { ClockAlertIcon } from "@/web/lib/icons";

import { useSendMessage } from "@/web/features/messages";
import { toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "@/web/lib/ui/menu";

const DELAYS_IN_MINUTES = [5, 10, 15] as const;

/** "Je serai en retard": a ready-made message in the lesson's chat, so nobody waits unaware. */
export function LateMenu({ conversationId }: { conversationId: string }) {
  const send = useSendMessage(conversationId);

  function warn(minutes: number) {
    send.mutate(
      {
        body: `Je serai en retard d’environ ${minutes} minutes.`,
        fileIds: [],
        linkType: null,
        linkId: null,
      },
      { onSuccess: () => toastSuccess("Retard signalé dans le chat de la séance") },
    );
  }

  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline" />}>
        <ClockAlertIcon aria-hidden="true" />
        Je serai en retard
      </MenuTrigger>
      <MenuPopup align="start">
        {DELAYS_IN_MINUTES.map((minutes) => (
          <MenuItem key={minutes} onClick={() => warn(minutes)}>
            D’environ {minutes} minutes
          </MenuItem>
        ))}
      </MenuPopup>
    </Menu>
  );
}
