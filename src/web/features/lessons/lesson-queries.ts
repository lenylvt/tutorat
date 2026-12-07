import { queryOptions } from "@tanstack/react-query";

import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

async function fetchMine(scope: "upcoming" | "past") {
  return call(api.api.lessons.mine.$get({ query: { scope } }));
}

async function fetchLesson(id: string) {
  return call(api.api.lessons[":id"].$get({ param: { id } }));
}

export const myLessonsQuery = (scope: "upcoming" | "past") =>
  queryOptions({ queryKey: ["lessons", "mine", scope], queryFn: async () => fetchMine(scope) });

export const lessonQuery = (id: string) =>
  queryOptions({ queryKey: ["lessons", id], queryFn: async () => fetchLesson(id) });

export type LessonCard = Awaited<ReturnType<typeof fetchMine>>[number];

export type LessonDetail = Awaited<ReturnType<typeof fetchLesson>>;
