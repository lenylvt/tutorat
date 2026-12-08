import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowRightIcon,
  CalendarIcon,
  HandHelpingIcon,
  HourglassIcon,
  InboxIcon,
} from "lucide-react";

import { isTeam } from "@/shared/roles";
import { inboxQuery } from "@/web/features/inbox";
import { LessonRow, myLessonsQuery } from "@/web/features/lessons";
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

  const count = inbox.data?.length ?? 0;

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

/** Next lessons, requests in progress, and the main action for each role. */
export function HomePage() {
  const viewer = useViewer();
  const isStudent = viewer.roles.includes("student");
  const isTutor = viewer.roles.includes("tutor");

  return (
    <Page title="Accueil">
      <PushPrompt />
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
      {(isStudent || isTutor) && <NextLessons />}
      {isStudent && <OpenRequests />}
    </Page>
  );
}
