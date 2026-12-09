import { describe, expect, it } from "vite-plus/test";

import { identifiantOf, monlyceeAddressSchema } from "./auth";

describe("monlyceeAddressSchema", () => {
  it("turns an identifiant into its monlycee.net address", () => {
    expect(monlyceeAddressSchema.parse(" Jeanne.Baut ")).toBe("jeanne.baut@monlycee.net");
    expect(monlyceeAddressSchema.parse("jean-marc.dupont2")).toBe("jean-marc.dupont2@monlycee.net");
  });

  it("takes the full address too", () => {
    expect(monlyceeAddressSchema.parse("jeanne.baut@MonLycee.net")).toBe(
      "jeanne.baut@monlycee.net",
    );
  });

  it("refuses another address with a message that says so", () => {
    const result = monlyceeAddressSchema.safeParse("jeanne@gmail.com");

    expect(result.error?.issues[0]?.message).toBe(
      "Saisissez votre identifiant monlycee.net, pas une autre adresse.",
    );
  });

  it("refuses what cannot be an identifiant", () => {
    expect(monlyceeAddressSchema.safeParse("jb").success).toBe(false);
    expect(monlyceeAddressSchema.safeParse(".jeanne").success).toBe(false);
    expect(monlyceeAddressSchema.safeParse("jeanne baut").success).toBe(false);
  });
});

describe("identifiantOf", () => {
  it("drops the ENT domain and keeps what people type", () => {
    expect(identifiantOf("jeanne.baut@monlycee.net")).toBe("jeanne.baut");
  });
});
