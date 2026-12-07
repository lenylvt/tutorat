/** Until its exclusivity ends, a request aimed at one tutor is shown to that tutor only. */
export function isVisibleTo(
  request: { targetTutorId: string | null; exclusiveUntil: Date | null },
  tutorId: string,
  now: Date,
) {
  return (
    request.targetTutorId === tutorId ||
    request.exclusiveUntil === null ||
    request.exclusiveUntil <= now
  );
}
