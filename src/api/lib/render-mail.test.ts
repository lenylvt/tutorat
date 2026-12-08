import { describe, expect, it } from "vite-plus/test";

import { renderMail } from "./render-mail";

const content = {
  heading: "Votre lien de connexion",
  paragraphs: ["Touchez le bouton <ici>."],
  action: { label: "Me connecter", url: "https://tutorat.example/verify?token=a&b=1" },
  footnote: "Si vous n’avez rien demandé, ignorez ce message.",
};

describe("renderMail", () => {
  it("escapes the content in the html body", () => {
    const { html } = renderMail(content);

    expect(html).toContain("Touchez le bouton &lt;ici&gt;.");
    expect(html).toContain('href="https://tutorat.example/verify?token=a&amp;b=1"');
  });

  it("keeps every block and the raw link in the text body", () => {
    expect(renderMail(content).text).toBe(
      [
        "Votre lien de connexion",
        "Touchez le bouton <ici>.",
        "Me connecter : https://tutorat.example/verify?token=a&b=1",
        "Si vous n’avez rien demandé, ignorez ce message.",
      ].join("\n\n"),
    );
  });

  it("shows the code in both bodies", () => {
    const { html, text } = renderMail({ ...content, code: "123456" });

    expect(html).toContain(">123456</p>");
    expect(text).toContain("Touchez le bouton <ici>.\n\n123456\n\nMe connecter");
  });

  it("leaves out the button and the footnote when there are none", () => {
    const { html, text } = renderMail({ ...content, action: undefined, footnote: undefined });

    expect(html).not.toContain("Le bouton ne marche pas");
    expect(text).toBe("Votre lien de connexion\n\nTouchez le bouton <ici>.");
  });
});
