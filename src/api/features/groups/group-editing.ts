import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";

import { groupChapters, groupMembers, groupSchedules, groups } from "../../../shared/db/schema";
import type { Db } from "../../lib/db";
import { notify } from "../notifications/notify";

export async function replaceGroupDetails(
  db: Db,
  groupId: string,
  chapterIds: Array<string>,
  schedules: Array<typeof groupSchedules.$inferInsert>,
) {
  await db.delete(groupChapters).where(eq(groupChapters.groupId, groupId));

  await db.delete(groupSchedules).where(eq(groupSchedules.groupId, groupId));

  if (chapterIds.length > 0) {
    await db.insert(groupChapters).values(chapterIds.map((chapterId) => ({ groupId, chapterId })));
  }

  if (schedules.length > 0) {
    await db.insert(groupSchedules).values(schedules);
  }
}

export async function inviteStudents(
  env: Env,
  db: Db,
  groupId: string,
  groupName: string,
  tutorName: string,
  studentIds: Array<string>,
) {
  const existing = await db.select().from(groupMembers).where(eq(groupMembers.groupId, groupId));

  const invited = studentIds.filter((id) => !existing.some((member) => member.studentId === id));

  if (invited.length === 0) {
    return [];
  }

  await db.insert(groupMembers).values(invited.map((studentId) => ({ groupId, studentId })));

  return [
    async () => {
      await notify(env, db, invited, "group_invite", {
        title: "Invitation à un groupe",
        body: `${tutorName} vous invite dans « ${groupName} ».`,
        link: `/groupes/${groupId}`,
      });
    },
  ];
}

export async function loadOwnGroup(db: Db, groupId: string, tutorId: string) {
  const [group] = await db.select().from(groups).where(eq(groups.id, groupId));

  if (group?.tutorId !== tutorId) {
    throw new HTTPException(404, { message: "Groupe introuvable." });
  }

  return group;
}
