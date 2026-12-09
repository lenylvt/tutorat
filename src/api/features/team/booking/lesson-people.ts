import { HTTPException } from "hono/http-exception";

import { canTutor } from "../../../../shared/roles";
import type { Db } from "../../../lib/db";
import { loadViewer } from "../../../lib/viewer";

/** The tutor or teacher the team puts in charge of a lesson. */
export async function loadLessonTutor(db: Db, tutorId: string) {
  const tutor = await loadViewer(db, tutorId);

  if (!tutor || !canTutor(tutor.roles)) {
    throw new HTTPException(400, { message: "Choisissez un tuteur ou un prof." });
  }

  return tutor;
}

/** A student the team seats in a lesson. */
export async function loadLessonStudent(db: Db, studentId: string) {
  const student = await loadViewer(db, studentId);

  if (!student?.roles.includes("student")) {
    throw new HTTPException(400, { message: "Cette personne n’est pas élève." });
  }

  return student;
}
