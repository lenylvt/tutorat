type Preview = {
  type: "lesson" | "group" | "direct" | "support";
  lastMessage: string | null;
  lastAuthorName: string | null;
  isLastMine: boolean;
};

/** The line under a conversation's title: who wrote last, then what. */
export function messagePreview({ type, lastMessage, lastAuthorName, isLastMine }: Preview) {
  if (lastMessage === null) {
    return "Pas encore de message";
  }

  const text = lastMessage === "" ? "Pièce jointe" : lastMessage;

  if (isLastMine) {
    return `Vous : ${text}`;
  }

  // Between two people the title already says who is writing.
  const firstName = lastAuthorName?.split(" ")[0];

  return type === "direct" || !firstName ? text : `${firstName} : ${text}`;
}
