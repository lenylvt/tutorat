import { describe, expect, it } from "vite-plus/test";

import { createRequestSchema } from "./requests";

const base = { chapterId: "chapter", message: "", targetTutorId: null, slots: [], fileIds: [] };

describe("createRequestSchema", () => {
  it("asks a lesson for at least one slot", () => {
    const result = createRequestSchema.safeParse({ ...base, kind: "lesson" });

    expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual(["slots"]);
  });

  it("asks a question for the question, not for slots", () => {
    expect(createRequestSchema.safeParse({ ...base, kind: "chat" }).success).toBe(false);

    expect(
      createRequestSchema.safeParse({
        ...base,
        kind: "chat",
        message: "Comment dériver un produit ?",
      }).success,
    ).toBe(true);
  });
});
