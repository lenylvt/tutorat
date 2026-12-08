import { DownloadIcon } from "@/web/lib/icons";

import { LEVEL_LABELS, TRACK_LABELS } from "@/shared/levels";
import { ROLE_LABELS } from "@/shared/roles";
import { downloadFile } from "@/web/lib/download/download-file";
import { toCsv } from "@/web/lib/download/to-csv";
import { todayInParis } from "@/web/lib/today";
import { Button } from "@/web/lib/ui/button";

import type { Person } from "../people-queries";

// Day only, the way a French spreadsheet reads a date.
const dayFormat = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "short",
  timeZone: "Europe/Paris",
});

const TUTOR_STATUS_LABELS = { none: null, pending: "À valider", active: "Actif" } as const;

const SUSPENSION_LABELS = { suspended: "Suspendu", blocked: "Bloqué" } as const;

function personRow(person: Person) {
  return [
    person.name,
    person.email,
    person.roles.map((role) => ROLE_LABELS[role]).join(", "),
    person.level ? LEVEL_LABELS[person.level] : null,
    person.track ? TRACK_LABELS[person.track] : null,
    person.classCode,
    TUTOR_STATUS_LABELS[person.tutorStatus],
    person.suspension ? SUSPENSION_LABELS[person.suspension] : null,
    person.lastSeenAt ? dayFormat.format(new Date(person.lastSeenAt)) : null,
    dayFormat.format(new Date(person.createdAt)),
  ];
}

/** The people the list shows, with its tab and filters, as a spreadsheet for the lycée's files. */
export function ExportPeopleButton({ people }: { people: ReadonlyArray<Person> }) {
  function exportPeople() {
    const csv = toCsv(
      [
        "Nom",
        "E-mail",
        "Rôles",
        "Niveau",
        "Voie",
        "Classe",
        "Tuteur",
        "Suspension",
        "Dernière visite",
        "Inscription",
      ],
      people.map(personRow),
    );

    downloadFile(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
      `tutorat-personnes-${todayInParis()}.csv`,
    );
  }

  if (people.length === 0) {
    return null;
  }

  return (
    <Button onClick={exportPeople} size="sm" variant="ghost">
      <DownloadIcon aria-hidden="true" />
      Exporter en CSV
    </Button>
  );
}
