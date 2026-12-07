import { useQuery } from "@tanstack/react-query";

import { LEVEL_LABELS, TRACK_LABELS, hasTrack } from "@/shared/levels";
import { ROLE_LABELS } from "@/shared/roles";
import { useViewer } from "@/web/features/session";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Badge } from "@/web/lib/ui/badge";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/web/lib/ui/tabs";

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

/** The four numbers the team checks first, before opening a tab. */
function Summary({ file }: { file: PersonFile }) {
  const figures = [
    { label: "Séances", value: file.lessons.length },
    { label: "Demandes", value: file.requests.length },
    { label: "Groupes", value: file.groups.length },
    { label: "Heures de dispo", value: file.availabilities.length },
  ];

  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {figures.map((figure) => (
        <div className="flex flex-col rounded-xl border bg-card px-4 py-3" key={figure.label}>
          <dt className="text-muted-foreground text-sm">{figure.label}</dt>
          <dd className="font-semibold text-2xl tabular-nums">{figure.value}</dd>
        </div>
      ))}
    </dl>
  );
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
  const viewer = useViewer();
  const { person } = file;
  const canEdit = viewer.roles.includes("admin") || viewer.roles.includes("staff");
  const openSuspensions = file.suspensions.filter(({ suspension }) => !suspension.liftedAt).length;

  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        {person.roles.map((role) => (
          <Badge key={role} variant="secondary">
            {ROLE_LABELS[role]}
          </Badge>
        ))}
        {person.tutorStatus === "pending" && <Badge variant="info">Tuteur à valider</Badge>}
        {openSuspensions > 0 && <Badge variant="warning">Suspendu</Badge>}
      </div>
      <Summary file={file} />
      <Tabs
        onValueChange={(next) => {
          const nextTab = PERSON_TABS.find((candidate) => candidate === next);

          if (nextTab) {
            onTabChange(nextTab);
          }
        }}
        value={tab}
      >
        <div className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          <TabsList>
            {PERSON_TABS.map((value) => (
              <TabsTab key={value} value={value}>
                {TAB_LABELS[value]}
                {value === "suivi" && openSuspensions + file.reports.length > 0 && (
                  <span className="text-muted-foreground tabular-nums">
                    {openSuspensions + file.reports.length}
                  </span>
                )}
              </TabsTab>
            ))}
          </TabsList>
        </div>
        <TabsPanel className="pt-3" value="profil">
          <Section title="Fiche">
            {canEdit ? (
              <PersonEditor person={person} />
            ) : (
              <p className="text-muted-foreground">
                Le staff et l’admin modifient la fiche ; vous pouvez suspendre.
              </p>
            )}
          </Section>
        </TabsPanel>
        <TabsPanel className="pt-3" value="tutorat">
          <PersonTutoring file={file} />
        </TabsPanel>
        <TabsPanel className="pt-3" value="activite">
          <PersonActivity file={file} />
        </TabsPanel>
        <TabsPanel className="pt-3" value="suivi">
          <PersonTracking file={file} />
        </TabsPanel>
      </Tabs>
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
  const isTutor = person?.roles.includes("tutor") ?? false;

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
