import type { FormEvent, ReactNode } from "react";

/** The id the step frame's Continue button submits, whichever step is shown. */
export const ONBOARDING_FORM_ID = "onboarding-step";

export type OnboardingStepProps = { onDone: () => void };

type StepFormProps = {
  onSubmit: () => void;
  children: ReactNode;
};

/** A step's answers as a form, so Enter in a field and the frame's Continue button both send it. */
export function StepForm({ onSubmit, children }: StepFormProps) {
  return (
    <form
      className="flex flex-col gap-5"
      id={ONBOARDING_FORM_ID}
      noValidate
      onSubmit={(event: FormEvent) => {
        event.preventDefault();

        onSubmit();
      }}
    >
      {children}
    </form>
  );
}
