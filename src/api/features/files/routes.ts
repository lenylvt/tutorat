import { and, eq, inArray, isNull, or } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import {
  fileLinks,
  files,
  groupMembers,
  groups,
  lessonStudents,
  lessons,
  subjects,
} from "../../../shared/db/schema";
import {
  FILE_TOO_LARGE_MESSAGE,
  MAX_FILE_BYTES,
  fileEditSchema,
  newFileSchema,
} from "../../../shared/files";
import type { AppEnv } from "../../lib/app-env";
import { inBatches } from "../../lib/in-batches";
import { validate } from "../../lib/validate";
import { requireActive, requireViewer } from "../../lib/viewer";
import { contentDisposition } from "./content-disposition";
import { canReadFile } from "./file-access";
import { signedUploadUrl } from "./signed-upload";

async function loadFile(c: { get: (key: "db") => AppEnv["Variables"]["db"] }, id: string) {
  const [file] = await c
    .get("db")
    .select()
    .from(files)
    .where(and(eq(files.id, id), isNull(files.deletedAt)));

  if (!file) {
    throw new HTTPException(404, { message: "Fichier introuvable." });
  }

  return file;
}

export const fileRoutes = new Hono<AppEnv>()
  // The library: my files, plus those shared in my lessons and groups, each with its subject and lesson.
  .get("/", async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");

    const myLessons = await db
      .select({ id: lessons.id })
      .from(lessons)
      .leftJoin(lessonStudents, eq(lessonStudents.lessonId, lessons.id))
      .where(or(eq(lessons.tutorId, viewer.id), eq(lessonStudents.studentId, viewer.id)));

    const myGroups = await db
      .select({ id: groups.id })
      .from(groups)
      .leftJoin(groupMembers, eq(groupMembers.groupId, groups.id))
      .where(
        or(
          eq(groups.tutorId, viewer.id),
          and(eq(groupMembers.studentId, viewer.id), eq(groupMembers.status, "accepted")),
        ),
      );

    const targetIds = [...new Set([...myLessons, ...myGroups].map((row) => row.id))];

    const links = await inBatches(targetIds, async (slice) =>
      db.select().from(fileLinks).where(inArray(fileLinks.targetId, slice)),
    );

    const sharedIds = [...new Set(links.map((link) => link.fileId))];

    const libraryFile = { file: files, subjectName: subjects.name };
    const isListed = and(isNull(files.deletedAt), eq(files.isUploaded, true));

    const owned = await db
      .select(libraryFile)
      .from(files)
      .leftJoin(subjects, eq(subjects.id, files.subjectId))
      .where(and(isListed, eq(files.ownerId, viewer.id)));

    const shared = await inBatches(sharedIds, async (slice) =>
      db
        .select(libraryFile)
        .from(files)
        .leftJoin(subjects, eq(subjects.id, files.subjectId))
        .where(and(isListed, inArray(files.id, slice))),
    );

    const rows = [...new Map([...owned, ...shared].map((row) => [row.file.id, row])).values()]
      .toSorted((a, b) => b.file.createdAt.getTime() - a.file.createdAt.getTime())
      .slice(0, 300);

    const lessonIds = links
      .filter((link) => link.targetType === "lesson")
      .map((link) => link.targetId);

    const lessonRows = await inBatches(lessonIds, async (slice) =>
      db
        .select({ id: lessons.id, date: lessons.date, subjectName: subjects.name })
        .from(lessons)
        .innerJoin(subjects, eq(subjects.id, lessons.subjectId))
        .where(inArray(lessons.id, slice)),
    );

    return c.json(
      rows.map(({ file, subjectName }) => {
        const lessonLink = links.find(
          (link) => link.fileId === file.id && link.targetType === "lesson",
        );

        const lesson = lessonRows.find((row) => row.id === lessonLink?.targetId);

        return {
          id: file.id,
          name: file.name,
          contentType: file.contentType,
          size: file.size,
          createdAt: file.createdAt,
          isMine: file.ownerId === viewer.id,
          subjectId: file.subjectId,
          subjectName: subjectName ?? lesson?.subjectName ?? null,
          lesson: lesson ? { id: lesson.id, date: lesson.date } : null,
        };
      }),
    );
  })
  .post("/", validate("json", newFileSchema), async (c) => {
    const viewer = requireActive(c);
    const input = c.req.valid("json");
    const id = crypto.randomUUID();
    const r2Key = `${viewer.id}/${id}`;

    await c
      .get("db")
      .insert(files)
      .values({ id, ownerId: viewer.id, r2Key, ...input });

    const signedUrl = await signedUploadUrl(c.env, r2Key, input.contentType);

    return c.json({ id, uploadUrl: signedUrl ?? `/api/files/${id}/content` }, 201);
  })
  // Fallback upload path, streamed to R2 without buffering.
  .put("/:id/content", async (c) => {
    const viewer = requireActive(c);

    const file = await loadFile(c, c.req.param("id"));

    if (file.ownerId !== viewer.id || !c.req.raw.body) {
      throw new HTTPException(403, { message: "Envoi refusé." });
    }

    // R2 needs the length of a streamed body anyway, and it lets the limit apply before any byte.
    const length = Number(c.req.header("content-length"));

    if (!Number.isInteger(length) || length < 1) {
      throw new HTTPException(411, { message: "Taille du fichier manquante." });
    }

    if (length > MAX_FILE_BYTES) {
      throw new HTTPException(413, { message: FILE_TOO_LARGE_MESSAGE });
    }

    await c.env.FILES.put(file.r2Key, c.req.raw.body, {
      httpMetadata: { contentType: file.contentType },
    });

    return c.body(null, 204);
  })
  .post("/:id/complete", async (c) => {
    const viewer = requireViewer(c);

    const file = await loadFile(c, c.req.param("id"));

    const stored = await c.env.FILES.head(file.r2Key);

    if (file.ownerId !== viewer.id || !stored) {
      throw new HTTPException(409, { message: "Le fichier n’est pas arrivé. Réessayez." });
    }

    // A signed R2 address does not bound the size it accepts: check what actually arrived.
    if (stored.size > MAX_FILE_BYTES) {
      await c.env.FILES.delete(file.r2Key);

      await c.get("db").update(files).set({ deletedAt: new Date() }).where(eq(files.id, file.id));

      throw new HTTPException(413, { message: FILE_TOO_LARGE_MESSAGE });
    }

    await c
      .get("db")
      .update(files)
      .set({ isUploaded: true, size: stored.size })
      .where(eq(files.id, file.id));

    return c.json({
      id: file.id,
      name: file.name,
      contentType: file.contentType,
      size: stored.size,
    });
  })
  .get("/:id/content", async (c) => {
    const viewer = requireViewer(c);

    const file = await loadFile(c, c.req.param("id"));

    if (!(await canReadFile(c.get("db"), viewer, file))) {
      throw new HTTPException(404, { message: "Fichier introuvable." });
    }

    const object = await c.env.FILES.get(file.r2Key);

    if (!object) {
      throw new HTTPException(404, { message: "Ce fichier a été supprimé." });
    }

    return new Response(object.body, {
      headers: {
        "Content-Type": file.contentType,
        "Content-Length": String(object.size),
        "Content-Disposition": contentDisposition(file.contentType, file.name),
        // The declared type is the uploader's word: never let the browser guess a riskier one.
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600",
      },
    });
  })
  .patch("/:id", validate("json", fileEditSchema), async (c) => {
    const viewer = requireViewer(c);

    const file = await loadFile(c, c.req.param("id"));

    if (file.ownerId !== viewer.id) {
      throw new HTTPException(403, { message: "Ce fichier n’est pas à vous." });
    }

    await c.get("db").update(files).set(c.req.valid("json")).where(eq(files.id, file.id));

    return c.body(null, 204);
  })
  .delete("/:id", async (c) => {
    const viewer = requireViewer(c);

    const file = await loadFile(c, c.req.param("id"));

    if (file.ownerId !== viewer.id) {
      throw new HTTPException(403, { message: "Ce fichier n’est pas à vous." });
    }

    await c.env.FILES.delete(file.r2Key);

    await c.get("db").update(files).set({ deletedAt: new Date() }).where(eq(files.id, file.id));

    return c.body(null, 204);
  });
