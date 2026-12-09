import { GraduationCapIcon } from "@/web/lib/icons";

import { Button } from "@/web/lib/ui/button";
import { Spinner } from "@/web/lib/ui/spinner";

import { useBecomeTutor } from "./use-become-tutor";

export function BecomeTutorButton({ variant = "default" }: { variant?: "default" | "outline" }) {
  const become = useBecomeTutor();

  return (
    <Button
      className="self-start max-sm:self-stretch"
      disabled={become.isPending}
      onClick={() => become.mutate()}
      variant={variant}
    >
      {become.isPending ? <Spinner aria-hidden="true" /> : <GraduationCapIcon aria-hidden="true" />}
      Devenir tuteur
    </Button>
  );
}
