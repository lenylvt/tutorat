type ThreadMessage = { id: string; authorId: string | null; createdAt: string };

/**
 * The first message someone else wrote after the reader's last visit. Nothing on a first visit:
 * a whole thread under a "Nouveaux messages" line says nothing.
 */
export function firstUnreadId(
  messages: ReadonlyArray<ThreadMessage>,
  viewerId: string,
  readUpTo: string | null,
) {
  if (readUpTo === null) {
    return null;
  }

  const readAt = new Date(readUpTo).getTime();

  return (
    messages.find(
      (message) => message.authorId !== viewerId && new Date(message.createdAt).getTime() > readAt,
    )?.id ?? null
  );
}
