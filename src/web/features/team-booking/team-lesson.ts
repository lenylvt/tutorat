import type { OpenHourAudience } from "@/shared/open-hours";

/** What the team's lesson tools read from the lesson page. */
export type TeamLesson = {
  id: string;
  status: "scheduled" | "cancelled";
  date: string;
  periodNumber: number;
  periodCount: number;
  roomId: string | null;
  chapterId: string | null;
  subjectId: string;
  tutor: { id: string; name: string };
  students: ReadonlyArray<{ id: string; name: string; isCancelled: boolean }>;
  openHour: { capacity: number; description: string | null } | null;
  team: { openHourAudience: OpenHourAudience | null } | null;
};
