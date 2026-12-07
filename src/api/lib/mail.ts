type Mail = { to: string; subject: string; text: string; html: string };

/**
 * Sends one e-mail through Cloudflare Email Service from the lenylvt.cc sending domain.
 * In dev (`DEV_SHOW_MAGIC_LINK`) the message is only logged, so local work never mails real pupils.
 */
export async function sendMail(env: Env, mail: Mail) {
  if (env.DEV_SHOW_MAGIC_LINK === "true") {
    console.warn(`[mail] ${mail.to} · ${mail.subject}\n${mail.text}`);

    return;
  }

  await env.EMAIL.send({ from: { email: env.MAIL_FROM, name: "Tutorat" }, ...mail });
}
