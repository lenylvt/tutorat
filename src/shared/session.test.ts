import { describe, expect, it } from "vite-plus/test";

import { magicLinkRequestSchema } from "./session";

const IDENTIFIANT = "jeanne.baut";

function accepts(callbackPath: string) {
  return magicLinkRequestSchema.safeParse({ identifiant: IDENTIFIANT, callbackPath }).success;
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
