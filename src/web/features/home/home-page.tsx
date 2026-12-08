import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowRightIcon,
  CalendarIcon,
  HandHelpingIcon,
  HourglassIcon,
  InboxIcon,
  LockIcon,
} from "@/web/lib/icons";

import { OPEN_HOURS_NAME } from "@/shared/open-hours-name";
import { canTutor, isTeam } from "@/shared/roles";
import { BecomeTutorButton, useCanBecomeTutor } from "@/web/features/become-tutor";
import { inboxCount, inboxQuery } from "@/web/features/inbox";
import { LessonRow, myLessonsQuery } from "@/web/features/lessons";
import { OpenHourRow, visibleOpenHoursQuery } from "@/web/features/open-hours";
import { PushPrompt } from "@/web/features/push";
import { RequestRow, myRequestsQuery } from "@/web/features/requests";
import { useViewer } from "@/web/features/session";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Alert, AlertDescription, AlertTitle } from "@/web/lib/ui/alert";
import { Button } from "@/web/lib/ui/button";

function NextLessons() {
  const viewer = useViewer();
  const lessons = useQuery(myLessonsQuery("upcoming"));
  const isStudent = viewer.roles.includes("student");

  return (
    <Section
      action={
        <Button render={<Link to="/seances" />} size="sm" variant="ghost">
          Tout voir
        </Button>
      }
      isFlush
      title="Prochaines séances"
    >
      {lessons.isPending && <LoadingRows count={2} isFlush />}
      {lessons.isError && (
        <div className="p-4">
          <ErrorState error={lessons.error} onRetry={() => void lessons.refetch()} />
        </div>
      )}
      {lessons.data?.length === 0 && (
        <EmptyState
          action={
            isStudent ? <Button render={<Link to="/aide" />}>Demander de l’aide</Button> : undefined
          }
          description={
            isStudent
              ? "Demandez de l’aide sur un chapitre : un tuteur vous répondra."
              : "Les séances que vous acceptez apparaîtront ici."
          }
          icon={CalendarIcon}
          title="Aucune séance prévue"
        />
      )}
      {lessons.data?.slice(0, 3).map((lesson) => (
        <LessonRow key={lesson.id} lesson={lesson} />
      ))}
    </Section>
  );
}

function OpenHoursForMe() {
  const cards = useQuery(visibleOpenHoursQuery);

  if (!cards.data || cards.data.length === 0) {
    return null;
  }

  return (
    <Section
      action={
        <Button render={<Link to="/open-hours" />} size="sm" variant="ghost">
          Tout voir
        </Button>
      }
      isFlush
      title={OPEN_HOURS_NAME}
    >
      {cards.data.slice(0, 3).map((card) => (
        <OpenHourRow card={card} key={card.id} />
      ))}
    </Section>
  );
}

function OpenRequests() {
  const requests = useQuery(myRequestsQuery);
  const open = requests.data?.filter((request) => request.status === "open") ?? [];

  if (open.length === 0) {
    return null;
  }

  return (
    <Section isFlush title="Mes demandes en cours">
      {open.map((request) => (
        <RequestRow key={request.id} request={request} />
      ))}
    </Section>
  );
}

function TutorSummary() {
  const viewer = useViewer();
  const inbox = useQuery({ ...inboxQuery, enabled: viewer.tutorStatus === "active" });

  if (viewer.tutorStatus === "pending") {
    return (
      <Alert variant="info">
        <HourglassIcon aria-hidden="true" />
        <AlertTitle>Vérification en cours par l’équipe</AlertTitle>
        <AlertDescription>
          Vous recevrez des demandes dès que votre profil de tuteur sera validé.
        </AlertDescription>
      </Alert>
    );
  }

  const count = inboxCount(inbox.data);

  return (
    <Button
      className="justify-between"
      render={<Link to="/demandes-recues" />}
      size="lg"
      variant="outline"
    >
      <span className="flex items-center gap-2">
        <InboxIcon aria-hidden="true" />
        {count === 0 ? "Demandes reçues" : `${count} demande${count > 1 ? "s" : ""} à regarder`}
      </span>
      <ArrowRightIcon aria-hidden="true" />
    </Button>
  );
}

// A terminale who declined tutoring while help for terminales is closed has no role at all.
function NoRole() {
  const viewer = useViewer();
  const canBecomeTutor = useCanBecomeTutor();

  return (
    <EmptyState
      action={canBecomeTutor ? <BecomeTutorButton /> : undefined}
      description={
        viewer.level === "tle"
          ? "L’équipe ne l’a pas encore ouverte. En attendant, vous pouvez aider les secondes et les premières comme tuteur."
          : "Votre compte n’a pas encore de rôle. Écrivez à l’équipe si c’est une erreur."
      }
      icon={LockIcon}
      title={
        viewer.level === "tle"
          ? "L’aide aux terminales n’est pas encore ouverte"
          : "Rien à faire ici pour l’instant"
      }
    />
  );
}

/** Next lessons, requests in progress, and the main action for each role. */
export function HomePage() {
  const viewer = useViewer();
  const isStudent = viewer.roles.includes("student");
  const isTutor = canTutor(viewer.roles);

  return (
    <Page title="Accueil">
      <PushPrompt />
      {/* The role's entry points side by side on a wide screen, stacked on a phone. */}
      <div className="grid grid-cols-1 gap-2 empty:hidden sm:grid-cols-2">
        {isStudent && !viewer.suspension && (
          <Button render={<Link to="/aide" />} size="lg">
            <HandHelpingIcon aria-hidden="true" />
            Demander de l’aide
          </Button>
        )}
        {isTutor && <TutorSummary />}
        {isTeam(viewer.roles) && (
          <Button
            className="justify-between"
            render={<Link to="/equipe" />}
            size="lg"
            variant="outline"
          >
            Tableau de bord de l’équipe
            <ArrowRightIcon aria-hidden="true" />
          </Button>
        )}
      </div>
      {!isStudent && !isTutor && !isTeam(viewer.roles) && <NoRole />}
      {(isStudent || isTutor) && <NextLessons />}
      {isStudent && <OpenRequests />}
      {isStudent && <OpenHoursForMe />}
    </Page>
  );
}
