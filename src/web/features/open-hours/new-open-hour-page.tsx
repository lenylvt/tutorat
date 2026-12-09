import { Page } from "@/web/lib/screen/page";

import { OpenHourForm } from "./form/open-hour-form";
import type { OpenHourStepSlug } from "./new-open-hour-search";

type NewOpenHourPageProps = {
  step: OpenHourStepSlug | undefined;
  onStepChange: (step: OpenHourStepSlug) => void;
};

export function NewOpenHourPage({ step, onStepChange }: NewOpenHourPageProps) {
  return (
    <Page title="Ouvrir une séance">
      <OpenHourForm onStepChange={onStepChange} step={step} />
    </Page>
  );
}
