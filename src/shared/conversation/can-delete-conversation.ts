/** The team may delete any conversation; the two people of a direct chat may delete theirs. */
export function canDeleteConversation(
  conversation: { type: string; isMember: boolean },
  isTeamViewer: boolean,
) {
  return isTeamViewer || (conversation.isMember && conversation.type === "direct");
}
