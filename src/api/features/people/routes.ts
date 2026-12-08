import { and, asc, eq, inArray, like, ne } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";

import { classes, userRoles, users } from "../../../shared/db/schema";
import { ROLES, TUTORING_ROLES } from "../../../shared/db/column-values";
import type { AppEnv } from "../../lib/app-env";
import { validate } from "../../lib/validate";
import { requireViewer } from "../../lib/viewer";
import { metPeopleIds } from "./met-people";
import { inList } from "../../lib/in-list";

const searchSchema = z.object({
  q: z.string().trim().max(60).default(""),
  role: z.enum(ROLES).optional(),
});

// D1 caps bound parameters per statement, so the "met" lookup goes by slices.
const ID_BATCH = 90;

/**
 * Finds people by name, to invite them to a group, give them a chapter or start a chat. People
 * the viewer had a lesson with come first; with nothing typed, only they are suggested.
 */
export const peopleRoutes = new Hono<AppEnv>().get(
  "/search",
  validate("query", searchSchema),
  async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");
    const { q, role } = c.req.valid("query");

    const met = await metPeopleIds(db, viewer.id);

    const metIds = [...met].filter((id) => id !== viewer.id);

    if (q.length < 2 && metIds.length === 0) {
      return c.json([]);
    }

    const pattern = `%${q.replaceAll("%", "").replaceAll("_", "")}%`;
    const columns = { id: users.id, name: users.name, classCode: classes.code, level: users.level };

    const matches =
      q.length >= 2
        ? await db
            .select(columns)
            .from(users)
            .leftJoin(classes, eq(classes.id, users.classId))
            .where(and(ne(users.id, viewer.id), like(users.name, pattern)))
            .orderBy(asc(users.name))
            .limit(60)
        : (
            await Promise.all(
              Array.from({ length: Math.ceil(metIds.length / ID_BATCH) }, async (_, index) =>
                db
                  .select(columns)
                  .from(users)
                  .leftJoin(classes, eq(classes.id, users.classId))
                  .where(inArray(users.id, metIds.slice(index * ID_BATCH, (index + 1) * ID_BATCH))),
              ),
            )
          ).flat();

    const withRole =
      role && matches.length > 0
        ? new Set(
            (
              await db
                .select({ userId: userRoles.userId })
                .from(userRoles)
                .where(
                  and(
                    // Searching for tutors finds teachers too: they take the same lessons.
                    role === "tutor"
                      ? inArray(userRoles.role, TUTORING_ROLES)
                      : eq(userRoles.role, role),
                    inList(
                      userRoles.userId,
                      matches.map((match) => match.id),
                    ),
                  ),
                )
            ).map((row) => row.userId),
          )
        : null;

    return c.json(
      matches
        .filter((match) => !withRole || withRole.has(match.id))
        .map((match) => ({ ...match, hasMet: met.has(match.id) }))
        .toSorted(
          (a, b) => Number(b.hasMet) - Number(a.hasMet) || a.name.localeCompare(b.name, "fr"),
        )
        .slice(0, 20),
    );
  },
);
