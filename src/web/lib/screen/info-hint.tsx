import { InfoIcon } from "@/web/lib/icons";

import { Button } from "@/web/lib/ui/button";
import { Popover, PopoverPopup, PopoverTrigger } from "@/web/lib/ui/popover";

/**
 * Help text behind an info button, so explanations stay one tap away instead of filling the
 * screen. A popover rather than a tooltip: tooltips never open on a phone's tap.
 */
export function InfoHint({ children }: { children: string }) {
  return (
    <Popover>
      <PopoverTrigger
        delay={300}
        openOnHover
        render={
          <Button
            aria-label={`Aide : ${children}`}
            className="text-muted-foreground"
            size="icon-xs"
            variant="ghost"
          />
        }
      >
        <InfoIcon aria-hidden="true" />
      </PopoverTrigger>
      <PopoverPopup className="max-w-72" side="bottom" tooltipStyle>
        {children}
      </PopoverPopup>
    </Popover>
  );
}
