import { describe, expect, it } from "vite-plus/test";

import { firstUnreadId } from "./first-unread";

const thread = [
  { id: "a", authorId: "tutor", createdAt: "2026-12-08T09:00:00.000Z" },
  { id: "b", authorId: "me", createdAt: "2026-12-08T09:05:00.000Z" },
  { id: "c", authorId: "me", createdAt: "2026-12-08T10:00:00.000Z" },
  { id: "d", authorId: "tutor", createdAt: "2026-12-08T10:01:00.000Z" },
];

describe("firstUnreadId", () => {
  it("points at the first message from someone else since the last visit", () => {
    expect(firstUnreadId(thread, "me", "2026-12-08T09:30:00.000Z")).toBe("d");
  });

  it("skips the reader's own messages written since", () => {
    expect(firstUnreadId(thread, "me", "2026-12-08T09:10:00.000Z")).toBe("d");
  });

  it("finds nothing when all was read, or on a first visit", () => {
    expect(firstUnreadId(thread, "me", "2026-12-08T11:00:00.000Z")).toBeNull();

    expect(firstUnreadId(thread, "me", null)).toBeNull();
  });
});
