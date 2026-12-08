import { Badge } from "@/web/lib/ui/badge";

import { ALERT_KIND_LABELS } from "./alert-kind";
import type { AlertKind } from "./alert-kind";

/** What an alert is about, in warning colours when something on site needs a hand. */
export function AlertKindBadge({ kind }: { kind: AlertKind }) {
  return (
    <Badge variant={kind === "report" || kind === "room_full" ? "warning" : "info"}>
      {ALERT_KIND_LABELS[kind]}
    </Badge>
  );
}
