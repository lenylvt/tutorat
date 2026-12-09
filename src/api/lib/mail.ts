import { z } from "zod";

type Mail = { to: string; subject: string; text: string; html: string };

const RELOOP_SEND_URL = "https://reloop.sh/api/mail/v1/send";

const reloopErrorSchema = z.object({ message: z.string(), why: z.string().optional() }).loose();

/**
 * Sends one e-mail through Reloop, from the mail.tutorat.lenylvt.cc domain verified there.
 * Not Cloudflare Email Service: monlycee.net refuses its mail (450, reverse hostname).
 * In dev (`DEV_SHOW_MAGIC_LINK`) the message is only logged, so local work never mails real pupils.
 */
export async function sendMail(env: Env, mail: Mail) {
  if (env.DEV_SHOW_MAGIC_LINK === "true") {
    console.warn(`[mail] ${mail.to} · ${mail.subject}\n${mail.text}`);

    return;
  }

  const response = await fetch(RELOOP_SEND_URL, {
    method: "POST",
    // Reloop refuses a request without a User-Agent, and a Worker's fetch sends none.
    headers: {
      "x-api-key": env.RELOOP_API_KEY,
      "Content-Type": "application/json",
      "User-Agent": "tutorat",
    },
    body: JSON.stringify({ from: `Tutorat <${env.MAIL_FROM}>`, ...mail }),
  });

  if (!response.ok) {
    const failure = reloopErrorSchema.safeParse(await response.json().catch(() => null));

    const reason = failure.success
      ? `${failure.data.message}${failure.data.why === undefined ? "" : ` (${failure.data.why})`}`
      : `HTTP ${response.status}`;

    throw new Error(`Reloop refused the mail to ${mail.to}: ${reason}`);
  }
}
