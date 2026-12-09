import { useIsMutating, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { sessionQuery, useViewer } from "@/web/features/session";
import { ChromeColor } from "@/web/features/shell";
import { TutorAvailabilityStep, TutorChaptersStep } from "@/web/features/tutor";
import { useDocumentTitle } from "@/web/lib/hooks/use-document-title";
import { ArrowRightIcon } from "@/web/lib/icons";
import { StepFrame } from "@/web/lib/screen/step-frame";
import { Button } from "@/web/lib/ui/button";
import { Spinner } from "@/web/lib/ui/spinner";

import { InfoStep } from "./info-step";
import { isRunningInstalled } from "./install-platform";
import { InstallStep } from "./install-step";
import type { OnboardingStepSlug } from "./onboarding-search";
import { ONBOARDING_STEP_COPY, onboardingBlocker, onboardingSteps } from "./onboarding-steps";
import type { OnboardingRole } from "./onboarding-steps";
import { RoleStep } from "./role-step";
import { SchoolStep } from "./school-step";
import { ONBOARDING_FORM_ID } from "./step-form";
import { TutorCapacityStep } from "./tutor-capacity-step";
import { TutorCharterStep } from "./tutor-charter-step";

type OnboardingPageProps = {
  step: OnboardingStepSlug | undefined;
  onStepChange: (step: OnboardingStepSlug) => void;
};

/**
 * First visit, in the step frame of every form of the app: what the tutoring is, student or
 * teacher and the name, the class for a student, the tutor profile for tutors, then installing
 * the app. Each step saves when the person continues; the step lives in the URL so the back
 * gesture goes one step back.
 */
export function OnboardingPage({ step: stepSlug, onStepChange }: OnboardingPageProps) {
  useDocumentTitle("Bienvenue");

  const viewer = useViewer();
  const queryClient = useQueryClient();

  const [role, setRole] = useState<OnboardingRole>(() =>
    viewer.roles.includes("teacher") ? "teacher" : "student",
  );

  // Given on the Profil step, saved there for a teacher and with the class for a student.
  const [name, setName] = useState(viewer.name);
  const [isInstalled] = useState(isRunningInstalled);
  // Every step saves through its own mutation: while one runs, Continue waits.
  const isSaving = useIsMutating() > 0;

  const steps = onboardingSteps(viewer, role);

  const wanted = Math.max(
    0,
    steps.findIndex((key) => ONBOARDING_STEP_COPY[key].slug === stepSlug),
  );

  // A step opens only once the ones before it are saved: after a reload, or a shared link.
  const blocking = steps.findIndex(
    (key, index) => index < wanted && onboardingBlocker(key, viewer, role) !== null,
  );

  const stepIndex = blocking === -1 ? wanted : blocking;
  const step = steps[stepIndex] ?? "info";
  const isLast = stepIndex === steps.length - 1;
  const copy = ONBOARDING_STEP_COPY[step];

  // The slide follows the move, whether it came from a button or the phone's back gesture.
  const [shown, setShown] = useState<{ index: number; direction: 1 | -1 }>({
    index: stepIndex,
    direction: 1,
  });

  if (shown.index !== stepIndex) {
    setShown({ index: stepIndex, direction: stepIndex > shown.index ? 1 : -1 });
  }

  function goTo(index: number) {
    const next = steps[index];

    if (next) {
      onStepChange(ONBOARDING_STEP_COPY[next].slug);
    }
  }

  // The list may have grown once the profile was saved (tutor steps): the next step is read from it then.
  function next() {
    // Each save re-reads the session before calling this: its viewer holds the new roles.
    const fresh = queryClient.getQueryData(sessionQuery.queryKey)?.viewer ?? viewer;
    const after = onboardingSteps(fresh, role)[stepIndex + 1];

    if (after) {
      onStepChange(ONBOARDING_STEP_COPY[after].slug);
    }
  }

  return (
    <main className="flex min-h-dvh justify-center bg-muted-solid px-4 pt-[max(env(safe-area-inset-top),2rem)] pb-[max(env(safe-area-inset-bottom),2rem)]">
      <ChromeColor />
      <div className="w-full max-w-3xl">
        <StepFrame
          current={stepIndex}
          description={copy.description}
          direction={shown.direction}
          next={
            <Button disabled={isSaving} form={ONBOARDING_FORM_ID} type="submit">
              {isSaving && <Spinner aria-hidden="true" />}
              {isLast ? (isInstalled ? "Commencer" : "C’est installé") : "Continuer"}
              {!isLast && !isSaving && <ArrowRightIcon aria-hidden="true" />}
            </Button>
          }
          onBack={() => goTo(stepIndex - 1)}
          onStepSelect={goTo}
          steps={steps.map((key) => ({ key, label: ONBOARDING_STEP_COPY[key].label }))}
          title={copy.title}
        >
          {step === "info" && <InfoStep onDone={next} />}
          {step === "role" && (
            <RoleStep
              name={name}
              onDone={next}
              onNameChange={setName}
              onRoleChange={setRole}
              role={role}
            />
          )}
          {step === "school" && <SchoolStep name={name} onDone={next} />}
          {step === "chapters" && <TutorChaptersStep formId={ONBOARDING_FORM_ID} onDone={next} />}
          {step === "availability" && (
            <TutorAvailabilityStep formId={ONBOARDING_FORM_ID} onDone={next} />
          )}
          {step === "capacity" && <TutorCapacityStep onDone={next} />}
          {step === "charter" && <TutorCharterStep onDone={next} />}
          {step === "install" && <InstallStep />}
        </StepFrame>
      </div>
    </main>
  );
}
