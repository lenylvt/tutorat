import { describe, expect, it } from "vite-plus/test";

import { isVisibleTo } from "./request-visibility";

const now = new Date("2026-12-07T10:00:00Z");

describe("isVisibleTo", () => {
  it("shows an open request to everyone", () => {
    expect(isVisibleTo({ targetTutorId: null, exclusiveUntil: null }, "t1", now)).toBe(true);
  });

  it("keeps a targeted request for its tutor during the exclusivity", () => {
    const request = { targetTutorId: "t1", exclusiveUntil: new Date("2026-12-08T10:00:00Z") };

    expect(isVisibleTo(request, "t1", now)).toBe(true);
    expect(isVisibleTo(request, "t2", now)).toBe(false);
  });

  it("shows a targeted request to everyone once the exclusivity ends", () => {
    const request = { targetTutorId: "t1", exclusiveUntil: new Date("2026-12-07T09:00:00Z") };

    expect(isVisibleTo(request, "t2", now)).toBe(true);
  });
});
