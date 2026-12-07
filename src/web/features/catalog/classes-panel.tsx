import { canAdminister } from "@/shared/roles";
import { useSchool, useViewer } from "@/web/features/session";
import { Panel } from "@/web/lib/screen/panel";

import { AllowlistSection } from "./allowlist-section";
import { ClassesSection } from "./classes-section";
import { LanguagesSection } from "./languages-section";

export function ClassesPanel() {
  const school = useSchool();
  const canEdit = canAdminister(useViewer().roles);

  return (
    <Panel description={canEdit ? undefined : "Seuls le staff et l’admin modifient ces listes."}>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <ClassesSection canEdit={canEdit} classes={school.classes} />
        <div className="flex flex-col gap-5">
          <LanguagesSection canEdit={canEdit} languages={school.languages} />
          <AllowlistSection canEdit={canEdit} />
        </div>
      </div>
    </Panel>
  );
}
