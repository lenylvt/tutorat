import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";

import { GroupForm } from "./group-form";

export function NewGroupPage() {
  return (
    <Page title="Créer un groupe">
      <Section title="Groupe">
        <GroupForm />
      </Section>
    </Page>
  );
}
