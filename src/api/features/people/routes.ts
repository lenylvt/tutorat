import { and, asc, eq, inArray, like, ne } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";

import { ROLES, classes, userRoles, users } from "../../../shared/db/schema";
import type { AppEnv } from "../../lib/app-env";
import { validate } from "../../lib/validate";
import { requireViewer } from "../../lib/viewer";

const searchSchema = z.object({
  q: z.string().trim().min(2).max(60),
  role: z.enum(ROLES).optional(),
});

/** Finds people by name, to invite them to a group or start a chat. */
export const peopleRoutes = new Hono<AppEnv>().get(
  "/search",
  validate("query", searchSchema),
  async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");
    const { q, role } = c.req.valid("query");
    const pattern = `%${q.replaceAll("%", "").replaceAll("_", "")}%`;

    const matches = await db
      .select({ id: users.id, name: users.name, classCode: classes.code, level: users.level })
      .from(users)
      .leftJoin(classes, eq(classes.id, users.classId))
      .where(and(ne(users.id, viewer.id), like(users.name, pattern)))
      .orderBy(asc(users.name))
      .limit(60);

    if (!role || matches.length === 0) {
      return c.json(matches.slice(0, 20));
    }

    const withRole = await db
      .select({ userId: userRoles.userId })
      .from(userRoles)
      .where(
        and(
          eq(userRoles.role, role),
          inArray(
            userRoles.userId,
            matches.map((match) => match.id),
          ),
        ),
      );

    return c.json(
      matches.filter((match) => withRole.some((row) => row.userId === match.id)).slice(0, 20),
    );
  },
);
