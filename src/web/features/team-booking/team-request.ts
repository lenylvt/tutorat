/** What the team's request tools read from a row of the requests list. */
export type TeamRequest = {
  id: string;
  kind: "lesson" | "chat";
  status: "open" | "accepted" | "cancelled";
  studentId: string;
  studentName: string;
  chapterId: string;
  message: string | null;
  targetTutorId: string | null;
  targetTutorName: string | null;
  exclusiveUntil: string | null;
  slots: ReadonlyArray<{ date: string; periodNumber: number }>;
};
