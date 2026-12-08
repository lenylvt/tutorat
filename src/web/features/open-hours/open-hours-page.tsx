import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { HourglassIcon, PlusIcon, PresentationIcon } from "@/web/lib/icons";
import type { ReactNode } from "react";

import { OPEN_HOURS_NAME } from "@/shared/open-hours-name";
import { useViewer } from "@/web/features/session";
import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { FILTER_SELECT_CLASS } from "@/web/lib/controls/filter-select-class";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Alert, AlertDescription, AlertTitle } from "@/web/lib/ui/alert";
import { Button } from "@/web/lib/ui/button";

import { OpenHourRow, TeacherOpenHourRow } from "./open-hour-row";
import { myOpenHoursQuery, visibleOpenHoursQuery } from "./open-hours-queries";

const ALL_SUBJECTS = "toutes";

type ForMeProps = { subjectId: string | undefined; onSubjectChange: (next?: string) => void };

function OpenHoursForMe({ subjectId, onSubjectChange }: ForMeProps) {
  const cards = useQuery(visibleOpenHoursQuery);

  const subjects = [
    ...new Map((cards.data ?? []).map((card) => [card.subjectId, card.subjectName])),
  ].map(([value, label]) => ({ value, label }));

  const shown = (cards.data ?? []).filter(
    (card) => subjectId === undefined || card.subjectId === subjectId,
  );

  return (
    <Section
      action={
        subjects.length > 1 ? (
          <ChoiceSelect
            ariaLabel="Matière"
            className={FILTER_SELECT_CLASS}
            onChange={(next) => onSubjectChange(next === ALL_SUBJECTS ? undefined : next)}
            options={[{ value: ALL_SUBJECTS, label: "Toutes les matières" }, ...subjects]}
            placeholder="Matière"
            value={subjectId ?? ALL_SUBJECTS}
          />
        ) : undefined
      }
      isFlush
      title="Ouvertes pour moi"
    >
      {cards.isPending && <LoadingRows count={3} isFlush />}
      {cards.isError && (
        <div className="p-4">
          <ErrorState error={cards.error} onRetry={() => void cards.refetch()} />
        </div>
      )}
      {cards.data?.length === 0 && (
        <EmptyState
          description="Quand un prof ouvre une séance pour votre classe, elle apparaît ici et vous êtes prévenu."
          icon={PresentationIcon}
          title={`Aucune séance ${OPEN_HOURS_NAME} pour l’instant`}
        />
      )}
      {cards.data && cards.data.length > 0 && shown.length === 0 && (
        <p className="px-4 py-3 text-muted-foreground">Aucune séance dans cette matière.</p>
      )}
      {shown.map((card) => (
        <OpenHourRow card={card} key={card.id} />
      ))}
    </Section>
  );
}

function MyOpenHours({ createButton }: { createButton: ReactNode }) {
  const cards = useQuery(myOpenHoursQuery);

  return (
    <Section isFlush title="Mes séances ouvertes">
      {cards.isPending && <LoadingRows count={2} isFlush />}
      {cards.isError && (
        <div className="p-4">
          <ErrorState error={cards.error} onRetry={() => void cards.refetch()} />
        </div>
      )}
      {cards.data?.length === 0 && (
        <EmptyState
          action={createButton}
          description="Choisissez un créneau et les élèves concernés : ils s’inscrivent eux-mêmes."
          icon={PresentationIcon}
          title="Aucune séance ouverte"
        />
      )}
      {cards.data?.map((card) => (
        <TeacherOpenHourRow card={card} key={card.id} />
      ))}
    </Section>
  );
}

/** Students find and join sessions meant for them; teachers open them and see who comes. */
export function OpenHoursPage({ subjectId, onSubjectChange }: ForMeProps) {
  const viewer = useViewer();
  const isTeacher = viewer.roles.includes("teacher");
  const canOpen = isTeacher && viewer.tutorStatus === "active";

  const createButton = canOpen ? (
    <Button render={<Link to="/open-hours/nouvelle" />}>
      <PlusIcon aria-hidden="true" />
      Ouvrir une séance
    </Button>
  ) : undefined;

  return (
    <Page actions={createButton} title={OPEN_HOURS_NAME}>
      {isTeacher && !canOpen && (
        <Alert variant="info">
          <HourglassIcon aria-hidden="true" />
          <AlertTitle>Vérification en cours par l’équipe</AlertTitle>
          <AlertDescription>
            Vous pourrez ouvrir des séances dès que votre profil de prof sera validé.
          </AlertDescription>
        </Alert>
      )}
      {canOpen && <MyOpenHours createButton={createButton} />}
      {viewer.roles.includes("student") && (
        <OpenHoursForMe onSubjectChange={onSubjectChange} subjectId={subjectId} />
      )}
    </Page>
  );
}
