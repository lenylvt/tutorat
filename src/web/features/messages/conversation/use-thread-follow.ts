import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { firstUnreadId } from "./first-unread";

type ThreadMessage = { id: string; authorId: string | null; createdAt: string };

// The very bottom of the page: scrolling the last message into view would leave it under the
// composer, which is pinned over the bottom edge.
function scrollPageToEnd() {
  window.scrollTo({ top: document.documentElement.scrollHeight });
}

/**
 * Where a thread opens and whether it follows. It opens on the first message that came in since
 * the last visit, or at the end. A new message scrolls in for someone already at the bottom, or
 * who just sent it; someone reading higher up is not pulled down and gets a count instead.
 */
export function useThreadFollow(
  messages: ReadonlyArray<ThreadMessage>,
  viewerId: string,
  readUpTo: string | null,
) {
  // Fixed at the first render: each later read moves the server's read mark on.
  const [firstUnread] = useState(() => firstUnreadId(messages, viewerId, readUpTo));

  const endRef = useRef<HTMLDivElement | null>(null);
  const unreadRef = useRef<HTMLDivElement | null>(null);
  const hasOpenedRef = useRef(false);
  const isAtBottomRef = useRef(true);
  const [isAtBottom, setAtBottom] = useState(true);
  const [seenCount, setSeenCount] = useState(messages.length);
  const count = messages.length;
  const lastAuthorId = messages.at(-1)?.authorId ?? null;

  if (isAtBottom && seenCount !== count) {
    setSeenCount(count);
  }

  const unseen = messages.slice(seenCount).filter((message) => message.authorId !== viewerId);

  const observeEnd = useCallback((node: HTMLDivElement | null) => {
    endRef.current = node;

    if (!node) {
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      const isVisible = entry?.isIntersecting ?? true;

      isAtBottomRef.current = isVisible;

      setAtBottom(isVisible);
    });

    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  // The bottom is read before the new message moves it: the observer only reports afterwards.
  useLayoutEffect(() => {
    const unread = unreadRef.current;

    if (!hasOpenedRef.current && unread) {
      unread.scrollIntoView({ block: "center" });
    } else if (!hasOpenedRef.current || isAtBottomRef.current || lastAuthorId === viewerId) {
      scrollPageToEnd();
    }

    hasOpenedRef.current = true;
  }, [count, lastAuthorId, viewerId]);

  // The keyboard opening takes half the screen: whoever was reading the end still sees it.
  useEffect(() => {
    const viewport = window.visualViewport;

    function keepEndInView() {
      if (isAtBottomRef.current) {
        scrollPageToEnd();
      }
    }

    viewport?.addEventListener("resize", keepEndInView);

    return () => viewport?.removeEventListener("resize", keepEndInView);
  }, []);

  return {
    firstUnreadId: firstUnread,
    unreadRef,
    observeEnd,
    isAtBottom,
    unseenCount: unseen.length,
    scrollToEnd: scrollPageToEnd,
  };
}
