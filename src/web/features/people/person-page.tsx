import { useQuery } from "@tanstack/react-query";

import { LEVEL_LABELS, TRACK_LABELS, hasTrack } from "@/shared/levels";
import { ROLE_LABELS, canTutor } from "@/shared/roles";
import { Page } from "@/web/lib/screen/page";
import { PageTabs } from "@/web/lib/screen/page-tabs";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Badge } from "@/web/lib/ui/badge";

import { PERSON_TABS } from "./person-search";
import type { PersonTab } from "./person-search";
import { personQuery } from "./people-queries";
import type { PersonFile } from "./people-queries";
import { PersonActions } from "./person-actions";
import { PersonActivity } from "./person-activity";
import { PersonEditor } from "./person-editor";
import { PersonTracking } from "./person-tracking";
import { PersonTutoring } from "./person-tutoring";

const TAB_LABELS = {
  profil: "Profil",
  tutorat: "Tutorat",
  activite: "Activité",
  suivi: "Suivi",
} satisfies Record<PersonTab, string>;

function schoolLine(person: PersonFile["person"]) {
  const parts = [
    person.email,
    person.level &&
      `${LEVEL_LABELS[person.level]}${hasTrack(person.level) && person.track ? ` ${TRACK_LABELS[person.track]}` : ""}`,
    person.className,
  ];

  return parts.filter(Boolean).join(" · ");
}

function PersonContent({
  file,
  tab,
  onTabChange,
}: {
  file: PersonFile;
  tab: PersonTab;
  onTabChange: (tab: PersonTab) => void;
}) {
  const { person } = file;
  // The suspension in force, not every row never lifted: an ended one no longer stops anyone.
  const isSuspended = person.suspension !== null;

  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        {person.roles.map((role) => (
          <Badge key={role} variant="secondary">
            {ROLE_LABELS[role]}
          </Badge>
        ))}
        {person.tutorStatus === "pending" && <Badge variant="info">Tuteur à valider</Badge>}
        {person.suspension && (
          <Badge variant="warning">
            {person.suspension.kind === "blocked" ? "Bloqué" : "Suspendu"}
          </Badge>
        )}
      </div>
      <PageTabs
        onChange={onTabChange}
        tabs={PERSON_TABS.map((value) => ({
          value,
          label: TAB_LABELS[value],
          count: value === "suivi" ? (isSuspended ? 1 : 0) + file.reports.length : undefined,
        }))}
        value={tab}
      />
      {tab === "profil" && (
        <Section title="Fiche">
          <PersonEditor person={person} />
        </Section>
      )}
      {tab === "tutorat" && <PersonTutoring file={file} />}
      {tab === "activite" && <PersonActivity file={file} />}
      {tab === "suivi" && <PersonTracking file={file} />}
    </>
  );
}

type PersonPageProps = {
  userId: string;
  tab: PersonTab | undefined;
  onTabChange: (tab: PersonTab) => void;
};

/** A person's file: who they are at the top, then one tab per question the team asks. */
export function PersonPage({ userId, tab, onTabChange }: PersonPageProps) {
  const file = useQuery(personQuery(userId));
  const person = file.data?.person;
  // A tutor's file opens on what they offer; anyone else's on their profile.
  const isTutor = canTutor(person?.roles ?? []);

  return (
    <Page
      actions={person && <PersonActions person={person} />}
      description={person ? schoolLine(person) : undefined}
      title={person?.name ?? "Personne"}
    >
      {file.isPending && <LoadingRows count={8} />}
      {file.isError && <ErrorState error={file.error} onRetry={() => void file.refetch()} />}
      {file.data && (
        <PersonContent
          file={file.data}
          onTabChange={onTabChange}
          tab={tab ?? (isTutor ? "tutorat" : "profil")}
        />
      )}
    </Page>
  );
}
