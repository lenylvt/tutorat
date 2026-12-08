import { motion } from "motion/react";
import { useState } from "react";

import { canTutor } from "@/shared/roles";
import { useViewer } from "@/web/features/session";
import { ChromeColor } from "@/web/features/shell";
import { TutorAvailabilityStep, TutorChaptersStep } from "@/web/features/tutor";
import { useDocumentTitle } from "@/web/lib/hooks/use-document-title";
import { spring } from "@/web/lib/springs";
import {
  Card,
  CardFrame,
  CardFrameDescription,
  CardFrameHeader,
  CardFrameTitle,
} from "@/web/lib/ui/card";

import { InfoStep } from "./info-step";
import { InstallStep } from "./install-step";
import { SchoolStep } from "./school-step";
import { TeacherStep } from "./teacher-step";
import { TutorCapacityStep } from "./tutor-capacity-step";

const STAGES = {
  info: { title: "Bienvenue", description: "Ce qu’il faut savoir avant de commencer." },
  school: { title: "Votre classe", description: "Pour vous proposer les bons chapitres." },
  teacher: {
    title: "Vous êtes prof",
    description: "L’équipe valide votre profil, puis les élèves peuvent vous trouver.",
  },
  chapters: {
    title: "Vos chapitres",
    description: "Vous recevrez les demandes sur ces chapitres.",
  },
  availability: {
    title: "Vos dispos",
    description: "Les créneaux où vous pouvez aider, semaine A et B.",
  },
  capacity: { title: "Taille des séances", description: "Combien d’élèves à la fois au plus." },
  install: { title: "Installer l’app", description: "Pour recevoir les notifications." },
} as const;

type Stage = keyof typeof STAGES;

function firstStage(viewer: ReturnType<typeof useViewer>) {
  if (!viewer.infoAcceptedAt) {
    return "info" satisfies Stage;
  }

  return viewer.classId || viewer.level === "alumni" || viewer.roles.includes("teacher")
    ? ("install" satisfies Stage)
    : ("school" satisfies Stage);
}

/** First visit: information to accept, class (or the teacher's name), the tutor profile, then installing the app. */
export function OnboardingPage() {
  useDocumentTitle("Bienvenue");

  const viewer = useViewer();
  const [requestedStage, setStage] = useState<Stage>(() => firstStage(viewer));

  const isTutorStage =
    requestedStage === "chapters" ||
    requestedStage === "availability" ||
    requestedStage === "capacity";

  // The tutor steps only exist once the school step has made the person a tutor.
  const stage = isTutorStage && !canTutor(viewer.roles) ? "install" : requestedStage;
  const stageCopy = STAGES[stage];

  return (
    <main className="flex min-h-dvh items-start justify-center bg-muted-solid px-4 pt-[max(env(safe-area-inset-top),2rem)] pb-[max(env(safe-area-inset-bottom),2rem)] sm:items-center">
      <ChromeColor />
      <motion.div className="w-full max-w-md" layout="position" transition={spring.slow}>
        <CardFrame>
          <CardFrameHeader>
            <CardFrameTitle>{stageCopy.title}</CardFrameTitle>
            <CardFrameDescription>{stageCopy.description}</CardFrameDescription>
          </CardFrameHeader>
          <Card>
            {stage === "info" && (
              <InfoStep onDone={() => setStage(viewer.classId ? "install" : "school")} />
            )}
            {stage === "school" && (
              <SchoolStep
                onDone={() => setStage("chapters")}
                onTeacher={() => setStage("teacher")}
              />
            )}
            {stage === "teacher" && (
              <TeacherStep
                onDone={() => setStage("chapters")}
                onStudent={() => setStage("school")}
              />
            )}
            {stage === "chapters" && <TutorChaptersStep onDone={() => setStage("availability")} />}
            {stage === "availability" && (
              <TutorAvailabilityStep onDone={() => setStage("capacity")} />
            )}
            {stage === "capacity" && <TutorCapacityStep onDone={() => setStage("install")} />}
            {stage === "install" && <InstallStep />}
          </Card>
        </CardFrame>
      </motion.div>
    </main>
  );
}
