import { expect, it } from "vite-plus/test";
import { previewImport } from "./preview-import";

it("prepares only unique new student accounts and separates invalid and existing IDs", () => {
  const preview = previewImport(
    "Jean-Marc.Dupont2; jean-marc.dupont2@monlycee.net, lea.martin\nxx 123",
    [{ email: "lea.martin@monlycee.net" }],
  );

  expect(preview.accounts).toEqual([
    {
      name: "Jean-Marc Dupont",
      email: "jean-marc.dupont2@monlycee.net",
      roles: ["student"],
      level: null,
      track: null,
      classId: null,
    },
  ]);

  expect(preview.skipped).toEqual(["lea.martin@monlycee.net"]);
  expect(preview.invalid).toEqual(["xx", "123@monlycee.net"]);
});
