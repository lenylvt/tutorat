import { isTeam } from "@/shared/roles";
import { matchesText } from "@/web/lib/matches-text";

import type { PeopleFilters, PeopleTab } from "./people-filters";
import type { Person } from "../people-queries";

type TabDefinition = {
  value: PeopleTab;
  label: string;
  includes: (person: Person) => boolean;
  /** The filters that make sense on this tab; the others are hidden and ignored. */
  filters: ReadonlyArray<"level" | "track" | "classId" | "subjectId">;
};

const STUDENTS: TabDefinition = {
  value: "students",
  label: "Élèves",
  includes: (person) => person.roles.includes("student"),
  filters: ["level", "track", "classId"],
};

export const TAB_DEFINITIONS: ReadonlyArray<TabDefinition> = [
  STUDENTS,
  {
    value: "tutors",
    label: "Tuteurs",
    includes: (person) => person.roles.includes("tutor") || person.tutorStatus === "pending",
    filters: ["level", "subjectId"],
  },
  {
    value: "teachers",
    label: "Profs",
    includes: (person) => person.roles.includes("teacher"),
    filters: ["subjectId"],
  },
  { value: "team", label: "Équipe", includes: (person) => isTeam(person.roles), filters: [] },
  {
    value: "todo",
    label: "À traiter",
    includes: (person) => person.tutorStatus === "pending" || person.suspension !== null,
    filters: [],
  },
  { value: "all", label: "Tous", includes: () => true, filters: ["level", "classId"] },
];

export function tabDefinition(tab: PeopleTab) {
  return TAB_DEFINITIONS.find((definition) => definition.value === tab) ?? STUDENTS;
}

export function matchesFilters(person: Person, filters: PeopleFilters) {
  const { includes, filters: allowed } = tabDefinition(filters.tab ?? "students");
  const isOn = (key: TabDefinition["filters"][number]) => allowed.includes(key);

  return (
    includes(person) &&
    matchesText(filters.q ?? "", person.name, person.email, person.classCode) &&
    (!isOn("level") || !filters.level || person.level === filters.level) &&
    (!isOn("track") || !filters.track || person.track === filters.track) &&
    (!isOn("classId") || !filters.classId || person.classId === filters.classId) &&
    (!isOn("subjectId") || !filters.subjectId || person.subjectIds.includes(filters.subjectId))
  );
}
