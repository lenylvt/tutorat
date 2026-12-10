import { describe, expect, it } from "vite-plus/test";

import { isInFilter, matchesConversation } from "./filter-conversations";

const conversation = {
  type: "lesson" as const,
  title: "Maths · mar. 12 janv.",
  lastMessage: "À demain",
  isUnread: true,
  participants: [{ id: "1", name: "Léa Martin" }],
};

describe("isInFilter", () => {
  it("keeps everything under all", () => {
    expect(isInFilter(conversation, "all")).toBe(true);
  });

  it("keeps unread conversations under unread", () => {
    expect(isInFilter(conversation, "unread")).toBe(true);
    expect(isInFilter({ ...conversation, isUnread: false }, "unread")).toBe(false);
  });

  it("keeps only its own kind under a type", () => {
    expect(isInFilter(conversation, "lesson")).toBe(true);
    expect(isInFilter(conversation, "group")).toBe(false);
  });
});

describe("matchesConversation", () => {
  it("finds a participant without accents", () => {
    expect(matchesConversation(conversation, "lea")).toBe(true);
  });

  it("finds words of the last message", () => {
    expect(matchesConversation(conversation, "demain")).toBe(true);
  });

  it("rejects words found nowhere", () => {
    expect(matchesConversation(conversation, "physique")).toBe(false);
  });
});
