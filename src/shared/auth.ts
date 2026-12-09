import { z } from "zod";

/** The domain of every ENT account: people type only what comes before it. */
export const MONLYCEE_DOMAIN = "monlycee.net";

/** The ENT webmail, where the sign-in mail arrives. */
export const MONLYCEE_WEBMAIL_URL = "https://web-mail.monlycee.net";

/**
 * A monlycee.net identifiant (usually prénom.nom, sometimes with digits or a hyphen), typed with or
 * without "@monlycee.net", parsed to the full address: it receives the sign-in mail and the
 * e-mail notifications.
 */
export const monlyceeAddressSchema = z
  .string()
  .trim()
  .toLowerCase()
  .transform((value) => value.replace(new RegExp(`@${MONLYCEE_DOMAIN}$`, "u"), ""))
  .pipe(
    z
      .string()
      .refine((identifiant) => !identifiant.includes("@"), {
        message: "Saisissez votre identifiant monlycee.net, pas une autre adresse.",
        abort: true,
      })
      .min(3, "Votre identifiant est trop court.")
      .regex(/^[a-z0-9][a-z0-9._-]*$/u, "Lettres, chiffres, points et tirets seulement."),
  )
  .transform((identifiant) => `${identifiant}@${MONLYCEE_DOMAIN}`);

/** What a person types for an address: "jeanne.baut@monlycee.net" becomes "jeanne.baut". */
export function identifiantOf(address: string) {
  return address.replace(new RegExp(`@${MONLYCEE_DOMAIN}$`, "u"), "");
}
