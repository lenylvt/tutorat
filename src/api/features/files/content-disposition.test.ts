import { describe, expect, it } from "vite-plus/test";

import { contentDisposition } from "./content-disposition";

describe("contentDisposition", () => {
  it("opens documents, pictures and media in the browser", () => {
    expect(contentDisposition("application/pdf", "fiche.pdf")).toBe(
      "inline; filename*=UTF-8''fiche.pdf",
    );

    expect(contentDisposition("image/jpeg", "photo.jpg")).toMatch(/^inline;/u);
    expect(contentDisposition("video/mp4", "cours.mp4")).toMatch(/^inline;/u);
    expect(contentDisposition("text/plain; charset=utf-8", "notes.txt")).toMatch(/^inline;/u);
  });

  it("downloads what could run script on the app's origin", () => {
    expect(contentDisposition("text/html", "page.html")).toMatch(/^attachment;/u);
    expect(contentDisposition("image/svg+xml", "schema.svg")).toMatch(/^attachment;/u);
    expect(contentDisposition("TEXT/HTML; charset=utf-8", "page.html")).toMatch(/^attachment;/u);
    expect(contentDisposition("application/xhtml+xml", "page.xhtml")).toMatch(/^attachment;/u);
  });

  it("downloads office documents and anything unknown", () => {
    expect(
      contentDisposition(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "exercices.docx",
      ),
    ).toMatch(/^attachment;/u);

    expect(contentDisposition("", "sans-type")).toMatch(/^attachment;/u);
  });

  it("encodes the name so it cannot break out of the header", () => {
    expect(contentDisposition("application/pdf", 'a"; b.pdf\r\nX: y')).toBe(
      "inline; filename*=UTF-8''a%22%3B%20b.pdf%0D%0AX%3A%20y",
    );
  });
});
