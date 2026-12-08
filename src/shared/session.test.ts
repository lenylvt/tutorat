import { describe, expect, it } from "vite-plus/test";

import { magicLinkRequestSchema } from "./session";

const EMAIL = "eleve@example.test";

function accepts(callbackPath: string) {
  return magicLinkRequestSchema.safeParse({ email: EMAIL, callbackPath }).success;
}

describe("magicLinkRequestSchema", () => {
  it("takes a path on this site", () => {
    expect(accepts("/seances/12?onglet=passees")).toBe(true);
    expect(accepts("/")).toBe(true);
  });

  it("refuses a path a browser reads as another site", () => {
    expect(accepts("//example.com/x")).toBe(false);
    expect(accepts(String.raw`/\example.com`)).toBe(false);
    expect(accepts("https://example.com")).toBe(false);
  });
});
