type WaitingRequest = { studentName: string; chapterTitle: string };

const NAMED_AT_MOST = 2;

const list = new Intl.ListFormat("fr", { type: "conjunction" });

function withChapter(request: WaitingRequest) {
  return `${request.studentName} (${request.chapterTitle})`;
}

/** One team notification for every request that crossed the alert delay in the same run. */
export function unansweredDigest(waiting: Array<WaitingRequest>) {
  const [only] = waiting;

  if (waiting.length === 1 && only) {
    return {
      title: "Demande sans réponse",
      body: `${only.studentName} attend un tuteur en ${only.chapterTitle}.`,
    };
  }

  // "et 1 autre" reads worse than naming the third person.
  const shown =
    waiting.length <= NAMED_AT_MOST + 1
      ? waiting.map(withChapter)
      : [
          ...waiting.slice(0, NAMED_AT_MOST).map(withChapter),
          `${waiting.length - NAMED_AT_MOST} autres`,
        ];

  return {
    title: `${waiting.length} demandes sans réponse`,
    body: `${list.format(shown)} attendent un tuteur.`,
  };
}
