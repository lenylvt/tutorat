import { describe, expect, it } from "vite-plus/test";

import { messagePreview } from "./message-preview";

const base = {
  type: "group" as const,
  lastMessage: "On commence à 14 h",
  lastAuthorName: "Hugo Petit",
  isLastMine: false,
};

describe("messagePreview", () => {
  it("names the author by first name in a group", () => {
    expect(messagePreview(base)).toBe("Hugo : On commence à 14 h");
  });

  it("leaves the name out between two people", () => {
    expect(messagePreview({ ...base, type: "direct" })).toBe("On commence à 14 h");
  });

  it("says when the reader wrote it", () => {
    expect(messagePreview({ ...base, isLastMine: true })).toBe("Vous : On commence à 14 h");
  });

  it("names a message made of files only", () => {
    expect(messagePreview({ ...base, type: "direct", lastMessage: "" })).toBe("Pièce jointe");
  });

  it("says when nothing was written yet", () => {
    expect(messagePreview({ ...base, lastMessage: null })).toBe("Pas encore de message");
  });
});
