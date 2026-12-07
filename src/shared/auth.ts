import { z } from "zod";

/** The monlycee.net domain every student address ends with; the student types only what comes before it. */
export const MONLYCEE_DOMAIN = "monlycee.net";

/** A monlycee.net identifiant: usually prénom.nom, sometimes with digits or a hyphen. */
export const identifiantSchema = z
  .string()
  .trim()
  .toLowerCase()
  .transform((value) => value.replace(new RegExp(`@${MONLYCEE_DOMAIN}$`), ""))
  .pipe(
    z
      .string()
      .min(3, "Votre identifiant est trop court.")
      .regex(/^[a-z0-9][a-z0-9._-]*$/, "Lettres, chiffres, points et tirets seulement."),
  );

export type Identifiant = z.infer<typeof identifiantSchema>;
