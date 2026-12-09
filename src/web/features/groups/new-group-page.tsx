import { Page } from "@/web/lib/screen/page";

import { GroupForm } from "./form/group-form";
import type { GroupStepSlug } from "./new-group-search";

type NewGroupPageProps = {
  step: GroupStepSlug | undefined;
  onStepChange: (step: GroupStepSlug) => void;
};

export function NewGroupPage({ step, onStepChange }: NewGroupPageProps) {
  return (
    <Page title="Créer un groupe">
      <GroupForm onStepChange={onStepChange} step={step} />
    </Page>
  );
}
