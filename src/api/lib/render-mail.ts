type MailContent = {
  heading: string;
  paragraphs: ReadonlyArray<string>;
  /** A one-time code shown large, for apps that cannot open the link themselves. */
  code?: string;
  action?: { label: string; url: string };
  footnote?: string;
};

// Mail clients drop <style> blocks and CSS variables, so the app's tokens are copied here as inline values.
const COLOR = {
  frame: "#f4f4f5",
  card: "#ffffff",
  foreground: "#171717",
  muted: "#525252",
  faint: "#a3a3a3",
  primary: "#262626",
  onPrimary: "#fafafa",
} as const;

const FONT =
  "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderAction(action: { label: string; url: string }) {
  const url = escapeHtml(action.url);

  return `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 0">
  <tr><td style="border-radius:12px;background:${COLOR.primary}">
    <a href="${url}" style="display:inline-block;padding:12px 20px;border-radius:12px;font-family:${FONT};font-size:15px;line-height:20px;font-weight:600;color:${COLOR.onPrimary};text-decoration:none">${escapeHtml(action.label)}</a>
  </td></tr>
</table>
<p style="margin:24px 0 0;font-family:${FONT};font-size:13px;line-height:18px;color:${COLOR.faint}">Le bouton ne marche pas ? Copiez ce lien dans votre navigateur :<br><a href="${url}" style="color:${COLOR.muted};word-break:break-all">${url}</a></p>`;
}

function renderCode(code: string) {
  return `<p style="margin:0 0 20px;padding:16px;border-radius:16px;background:${COLOR.frame};font-family:'Geist Mono',ui-monospace,SFMono-Regular,Menlo,monospace;font-size:32px;line-height:40px;font-weight:600;letter-spacing:8px;text-align:center;color:${COLOR.foreground}">${escapeHtml(code)}</p>`;
}

function renderHtml(content: MailContent) {
  const paragraphs = content.paragraphs
    .map(
      (paragraph) =>
        `<p style="margin:0 0 16px;font-family:${FONT};font-size:15px;line-height:24px;color:${COLOR.muted}">${escapeHtml(paragraph)}</p>`,
    )
    .join("");

  const footnote = content.footnote
    ? `<p style="margin:16px 0 0;font-family:${FONT};font-size:12px;line-height:16px;color:${COLOR.faint};text-align:center">${escapeHtml(content.footnote)}</p>`
    : "";

  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(content.heading)}</title>
</head>
<body style="margin:0;padding:0;background:${COLOR.frame}">
<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(content.paragraphs[0] ?? "")}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${COLOR.frame}">
  <tr><td align="center" style="padding:32px 16px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px">
      <tr><td style="padding:0 8px 16px">
        <p style="margin:0;font-family:${FONT};font-size:15px;line-height:20px;font-weight:600;color:${COLOR.foreground}">Tutorat</p>
      </td></tr>
      <tr><td style="background:${COLOR.card};border-radius:24px;padding:32px 28px">
        <h1 style="margin:0 0 12px;font-family:${FONT};font-size:22px;line-height:28px;font-weight:600;color:${COLOR.foreground}">${escapeHtml(content.heading)}</h1>
        ${paragraphs}
        ${content.code ? renderCode(content.code) : ""}
        ${content.action ? renderAction(content.action) : ""}
      </td></tr>
      <tr><td style="padding:0 8px">${footnote}</td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

function renderText(content: MailContent) {
  return [
    content.heading,
    ...content.paragraphs,
    content.code ?? "",
    content.action ? `${content.action.label} : ${content.action.url}` : "",
    content.footnote ?? "",
  ]
    .filter((block) => block !== "")
    .join("\n\n");
}

/** Builds the HTML and plain-text bodies of one mail in the app's look. */
export function renderMail(content: MailContent) {
  return { html: renderHtml(content), text: renderText(content) };
}
