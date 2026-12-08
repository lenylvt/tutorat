import { useRouter } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { useEffect } from "react";

import { ErrorState } from "@/web/lib/screen/status-views";

/**
 * A page whose data could not load: the reason, a retry, and a retry by itself as soon as the
 * phone is back online, since the installed app has no reload button.
 */
export function RouteError({ error }: ErrorComponentProps) {
  const router = useRouter();

  useEffect(() => {
    function retry() {
      void router.invalidate();
    }

    window.addEventListener("online", retry);

    return () => window.removeEventListener("online", retry);
  }, [router]);

  return (
    <div className="p-6">
      <ErrorState error={error} onRetry={() => void router.invalidate()} />
    </div>
  );
}
