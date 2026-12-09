import { and, eq, gte, inArray, isNull } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import { parisDate } from "../../../shared/calendar/paris-time";
import {
  conversations,
  groupMembers,
  groups,
  lessonStudents,
  lessons,
  subjects,
  users,
} from "../../../shared/db/schema";
import {
  groupBusyQuerySchema,
  groupFilesSchema,
  groupResponseSchema,
  groupSchema,
} from "../../../shared/groups";
import type { AppEnv } from "../../lib/app-env";
import { audit } from "../../lib/audit";
import { inBackground } from "../../lib/in-background";
import { loadSchoolCalendar } from "../../lib/schedule/school-calendar";
import { requireFeature } from "../../lib/settings";
import { validate } from "../../lib/validate";
import { requireActive, requireTutoring, requireViewer } from "../../lib/viewer";
import {
  addConversationMembers,
  createConversation,
  removeConversationMember,
} from "../conversations/create-conversation";
import { linkFiles } from "../files/file-links";
import { generateGroupLessons } from "./generate-lessons";
import { inviteStudents, loadEditableGroup, replaceGroupDetails } from "./group-editing";
import { closeGroup, reopenGroup } from "./group-closing";
import { loadGroupDetail } from "./load-group-detail";
import { requireFreeSchedules } from "./require-free-schedules";
import { tutorBusyLessons } from "./tutor-busy-lessons";

export const groupRoutes = new Hono<AppEnv>()
  .get("/mine", async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");

    const memberships = await db
      .select()
      .from(groupMembers)
      .where(eq(groupMembers.studentId, viewer.id));

    const rows = await db
      .select({ group: groups, subjectName: subjects.name, tutorName: users.name })
      .from(groups)
      .innerJoin(subjects, eq(subjects.id, groups.subjectId))
      .innerJoin(users, eq(users.id, groups.tutorId))
      .where(isNull(groups.archivedAt));

    return c.json(
      rows
        .filter(
          (row) =>
            row.group.tutorId === viewer.id ||
            memberships.some(
              (member) => member.groupId === row.group.id && member.status !== "declined",
            ),
        )
        .map((row) => ({
          ...row.group,
          subjectName: row.subjectName,
          tutorName: row.tutorName,
          myStatus:
            row.group.tutorId === viewer.id
              ? "tutor"
              : (memberships.find((member) => member.groupId === row.group.id)?.status ??
                "invited"),
        })),
    );
  })
  // The periods the group's tutor (or the viewer, for a new group) is already taken on, so the
  // form offers only the free ones.
  .get("/busy", validate("query", groupBusyQuerySchema), async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");
    const { groupId } = c.req.valid("query");

    const group = groupId ? await loadEditableGroup(db, groupId, viewer) : null;

    return c.json(await tutorBusyLessons(db, group?.tutorId ?? viewer.id, group?.id ?? null));
  })
  .post("/", validate("json", groupSchema), async (c) => {
    const viewer = requireActive(c);

    requireTutoring(c);

    const db = c.get("db");

    await requireFeature(db, "groups");

    const input = c.req.valid("json");

    await requireFreeSchedules(db, await loadSchoolCalendar(db), viewer.id, null, input.schedules);

    const [group] = await db
      .insert(groups)
      .values({ tutorId: viewer.id, name: input.name, subjectId: input.subjectId })
      .returning();

    if (!group) {
      throw new Error("Group not created");
    }

    await replaceGroupDetails(
      db,
      group.id,
      input.chapterIds,
      input.schedules.map((schedule) => ({ groupId: group.id, ...schedule })),
    );

    await createConversation(db, { type: "group", groupId: group.id, memberIds: [viewer.id] });

    const notifications = await inviteStudents(
      c.env,
      db,
      group.id,
      group.name,
      viewer.name,
      input.studentIds,
    );

    await generateGroupLessons(db, group.id);

    inBackground(c, Promise.all(notifications.map(async (send) => send())));

    return c.json(group, 201);
  })
  .put("/:id", validate("json", groupSchema), async (c) => {
    const viewer = requireActive(c);
    const db = c.get("db");

    const group = await loadEditableGroup(db, c.req.param("id"), viewer);

    const input = c.req.valid("json");

    await requireFreeSchedules(
      db,
      await loadSchoolCalendar(db),
      group.tutorId,
      group.id,
      input.schedules,
    );

    await db
      .update(groups)
      .set({ name: input.name, subjectId: input.subjectId })
      .where(eq(groups.id, group.id));

    await replaceGroupDetails(
      db,
      group.id,
      input.chapterIds,
      input.schedules.map((schedule) => ({ groupId: group.id, ...schedule })),
    );

    const [tutor] = await db
      .select({ name: users.name })
      .from(users)
      .where(eq(users.id, group.tutorId));

    // The invitation comes from the group's tutor, even when the team edits the group.
    const notifications = await inviteStudents(
      c.env,
      db,
      group.id,
      input.name,
      tutor?.name ?? viewer.name,
      input.studentIds,
    );

    const removed = (
      await db.select().from(groupMembers).where(eq(groupMembers.groupId, group.id))
    ).filter((member) => !input.studentIds.includes(member.studentId));

    for (const member of removed) {
      await db
        .delete(groupMembers)
        .where(
          and(eq(groupMembers.groupId, group.id), eq(groupMembers.studentId, member.studentId)),
        );
    }

    await generateGroupLessons(db, group.id);

    inBackground(c, Promise.all(notifications.map(async (send) => send())));

    if (group.tutorId !== viewer.id) {
      await audit(db, viewer.id, {
        action: "group.update",
        targetType: "group",
        targetId: group.id,
        before: group,
        after: input,
      });
    }

    return c.body(null, 204);
  })
  .post("/:id/archive", async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");

    const group = await loadEditableGroup(db, c.req.param("id"), viewer);

    await closeGroup(db, group.id);

    if (group.tutorId !== viewer.id) {
      await audit(db, viewer.id, {
        action: "group.archive",
        targetType: "group",
        targetId: group.id,
      });
    }

    return c.body(null, 204);
  })
  .post("/:id/reopen", async (c) => {
    const viewer = requireViewer(c);
    const db = c.get("db");

    const group = await loadEditableGroup(db, c.req.param("id"), viewer);

    await reopenGroup(db, group);

    if (group.tutorId !== viewer.id) {
      await audit(db, viewer.id, {
        action: "group.reopen",
        targetType: "group",
        targetId: group.id,
      });
    }

    return c.body(null, 204);
  })
  .post("/:id/respond", validate("json", groupResponseSchema), async (c) => {
    const viewer = requireActive(c);
    const db = c.get("db");
    const id = c.req.param("id");
    const { isAccepted } = c.req.valid("json");

    const [updated] = await db
      .update(groupMembers)
      .set({ status: isAccepted ? "accepted" : "declined" })
      .where(and(eq(groupMembers.groupId, id), eq(groupMembers.studentId, viewer.id)))
      .returning();

    if (!updated) {
      throw new HTTPException(404, { message: "Invitation introuvable." });
    }

    const [conversation] = await db
      .select()
      .from(conversations)
      .where(eq(conversations.groupId, id));

    if (conversation) {
      await (isAccepted
        ? addConversationMembers(db, conversation.id, [viewer.id])
        : removeConversationMember(db, conversation.id, viewer.id));
    }

    if (isAccepted) {
      await generateGroupLessons(db, id);
    } else {
      const future = await db
        .select({ id: lessons.id })
        .from(lessons)
        .where(and(eq(lessons.groupId, id), gte(lessons.date, parisDate(new Date()))));

      if (future.length > 0) {
        await db.delete(lessonStudents).where(
          and(
            eq(lessonStudents.studentId, viewer.id),
            inArray(
              lessonStudents.lessonId,
              future.map((row) => row.id),
            ),
          ),
        );
      }
    }

    return c.body(null, 204);
  })
  .post("/:id/files", validate("json", groupFilesSchema), async (c) => {
    const viewer = requireActive(c);
    const db = c.get("db");

    const group = await loadEditableGroup(db, c.req.param("id"), viewer);

    await linkFiles(db, viewer.id, c.req.valid("json").fileIds, "group", group.id);

    return c.body(null, 201);
  })
  .get("/:id", async (c) => {
    const viewer = requireViewer(c);

    return c.json(await loadGroupDetail(c.get("db"), c.req.param("id"), viewer));
  });
