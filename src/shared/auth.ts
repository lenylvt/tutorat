import { z } from "zod";

/** The address a person signs in with; it also receives their e-mail notifications. */
export const signInEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Adresse e-mail invalide."));
