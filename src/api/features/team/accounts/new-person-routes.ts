import { Hono } from "hono";

import { newPersonSchema } from "../../../../shared/team/new-person";
import type { AppEnv } from "../../../lib/app-env";
import { inBackground } from "../../../lib/in-background";
import { sendMail } from "../../../lib/mail";
import { renderMail } from "../../../lib/render-mail";
import { deletePerson } from "./delete-person";
import { requireAdmin, requireTeam } from "../../../lib/require-team";
import { validate } from "../../../lib/validate";
import { disconnectLive, publishLive } from "../../live/publish-live";
import { createPerson } from "./create-person";

/** Creates an account by hand and tells the person by e-mail where to sign in. */
export const newPersonRoutes = new Hono<AppEnv>()
  .post("/", validate("json", newPersonSchema), async (c) => {
    const actor = requireTeam(c);
    const input = c.req.valid("json");

    const person = await createPerson(c.get("db"), actor, input);

    const signInUrl = new URL("/connexion", c.req.url).toString();

    inBackground(
      c,
      sendMail(c.env, {
        to: input.email,
        subject: "Votre compte tutorat est prêt",
        ...renderMail({
          heading: "Votre compte tutorat est prêt",
          paragraphs: [
            `${actor.name}, de l’équipe du tutorat, vous a créé un compte. Connectez-vous avec votre identifiant Monlycée pour retrouver vos séances.`,
          ],
          action: { label: "Me connecter", url: signInUrl },
          footnote: "Si vous ne savez pas de quoi il s’agit, ignorez ce message.",
        }),
      }),
    );

    inBackground(c, publishLive(c.env, [actor.id], ["team"]));

    return c.json(person, 201);
  })
  .delete("/:id", async (c) => {
    const actor = requireAdmin(c);
    const id = c.req.param("id");

    const keys = await deletePerson(c.get("db"), actor.id, id);

    if (keys.length > 0) {
      inBackground(c, c.env.FILES.delete(keys));
    }

    inBackground(c, disconnectLive(c.env, [id]));

    inBackground(c, publishLive(c.env, [actor.id], ["team"]));

    return c.body(null, 204);
  });
