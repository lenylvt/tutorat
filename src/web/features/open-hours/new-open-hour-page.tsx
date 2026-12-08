import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";

import { OpenHourForm } from "./open-hour-form";

export function NewOpenHourPage() {
  return (
    <Page title="Ouvrir une séance">
      <Section title="Séance">
        <OpenHourForm />
      </Section>
    </Page>
  );
}
