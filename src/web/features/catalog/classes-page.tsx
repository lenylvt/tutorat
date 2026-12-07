import { canAdminister } from "@/shared/roles";
import { useSchool, useViewer } from "@/web/features/session";
import { Page } from "@/web/lib/screen/page";

import { AllowlistSection } from "./allowlist-section";
import { ClassesSection } from "./classes-section";

export function ClassesPage() {
  const school = useSchool();
  const canEdit = canAdminister(useViewer().roles);

  return (
    <Page
      title="Classes"
      description={canEdit ? undefined : "Seuls le staff et l’admin modifient ces listes."}
    >
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <ClassesSection canEdit={canEdit} classes={school.classes} />
        <AllowlistSection canEdit={canEdit} />
      </div>
    </Page>
  );
}
