import { BellRingIcon } from "@/web/lib/icons";
import { useState } from "react";

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/web/lib/ui/alert";
import { Button } from "@/web/lib/ui/button";
import { Spinner } from "@/web/lib/ui/spinner";

import { useEnablePush } from "./use-enable-push";

const DISMISSED_KEY = "tutorat-push-prompt-dismissed-at";
// "Plus tard" hides the prompt for a week, not for good: without push, tutors miss requests.
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

function isSnoozed() {
  const dismissedAt = Number(localStorage.getItem(DISMISSED_KEY));

  return Number.isFinite(dismissedAt) && Date.now() - dismissedAt < SNOOZE_MS;
}

/**
 * On the home page while this device has not been asked yet: the system prompt can only open from
 * a tap, so the app offers the tap. Nothing shows once allowed, refused, or where push is missing.
 */
export function PushPrompt() {
  const { permission, isPending, enable } = useEnablePush();
  const [isHidden, setIsHidden] = useState(isSnoozed);

  if (permission !== "default" || isHidden) {
    return null;
  }

  return (
    <Alert variant="info">
      <BellRingIcon aria-hidden="true" />
      <AlertTitle>Activez les notifications</AlertTitle>
      <AlertDescription>
        Pour savoir tout de suite quand une demande arrive, est acceptée ou qu’une séance change.
      </AlertDescription>
      <AlertAction>
        <Button
          onClick={() => {
            localStorage.setItem(DISMISSED_KEY, String(Date.now()));

            setIsHidden(true);
          }}
          size="sm"
          variant="ghost"
        >
          Plus tard
        </Button>
        <Button disabled={isPending} onClick={enable} size="sm">
          {isPending && <Spinner aria-hidden="true" />}
          Activer
        </Button>
      </AlertAction>
    </Alert>
  );
}
