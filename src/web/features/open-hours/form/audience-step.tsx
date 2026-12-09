import type { OpenHourAudience } from "@/shared/open-hours";
import { useSchool } from "@/web/features/session";

import { AudienceFields } from "../audience-fields";
import { audienceSummary } from "../audience-summary";

type AudienceStepProps = {
  value: OpenHourAudience;
  onChange: (next: OpenHourAudience) => void;
};

/** Who sees the session, read back in one line as the teacher picks. */
export function AudienceStep({ value, onChange }: AudienceStepProps) {
  const school = useSchool();

  return (
    <div className="flex flex-col gap-3">
      <AudienceFields onChange={onChange} value={value} />
      <p className="text-muted-foreground text-sm" role="status">
        Visible par : {audienceSummary({ ...value, chapterIds: [] }, school)}
      </p>
    </div>
  );
}
