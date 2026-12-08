import { DownloadIcon } from "@/web/lib/icons";

import { downloadFile } from "@/web/lib/download/download-file";
import { toCsv } from "@/web/lib/download/to-csv";
import { Button } from "@/web/lib/ui/button";

import type { TeamLesson } from "./team-queries";

// Times and dates as a French spreadsheet reads them.
const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Paris",
});

const dayFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeZone: "UTC" });

function lessonRow(lesson: TeamLesson) {
  const present = lesson.students.filter((student) => !student.isCancelled);

  return [
    dayFormat.format(new Date(lesson.date)),
    lesson.startsAt ? timeFormat.format(new Date(lesson.startsAt)) : null,
    lesson.endsAt ? timeFormat.format(new Date(lesson.endsAt)) : null,
    lesson.subjectName,
    lesson.chapterTitle,
    lesson.groupName,
    lesson.openHour ? "Open Hours" : null,
    lesson.tutor.name,
    present.map((student) => student.name).join(", "),
    present.length,
    lesson.roomName,
    lesson.status === "cancelled" ? "Annulée" : "Prévue",
  ];
}

type ExportLessonsButtonProps = { lessons: ReadonlyArray<TeamLesson>; monday: string };

/** The week's lessons the list shows, with its search and status, as a spreadsheet. */
export function ExportLessonsButton({ lessons, monday }: ExportLessonsButtonProps) {
  if (lessons.length === 0) {
    return null;
  }

  function exportLessons() {
    const csv = toCsv(
      [
        "Date",
        "Début",
        "Fin",
        "Matière",
        "Chapitre",
        "Groupe",
        "Type",
        "Tuteur",
        "Élèves",
        "Nombre d’élèves",
        "Salle",
        "Statut",
      ],
      lessons.map(lessonRow),
    );

    downloadFile(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
      `tutorat-seances-semaine-${monday}.csv`,
    );
  }

  return (
    <Button onClick={exportLessons} size="sm" variant="ghost">
      <DownloadIcon aria-hidden="true" />
      Exporter en CSV
    </Button>
  );
}
