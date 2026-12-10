import { queryOptions } from "@tanstack/react-query";

import type { TeamConversationFilter } from "@/shared/team/conversation-filter";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";

const lists = api.api.team.lists;

async function fetchTeamLessons(from: string, to: string) {
  return call(lists.lessons.$get({ query: { from, to } }));
}

export const teamLessonsQuery = (from: string, to: string) =>
  queryOptions({
    queryKey: ["team", "lessons", from, to],
    queryFn: async () => fetchTeamLessons(from, to),
  });

export type TeamLesson = Awaited<ReturnType<typeof fetchTeamLessons>>[number];

export const teamRequestsQuery = (status: "open" | "accepted" | "cancelled" | undefined) =>
  queryOptions({
    queryKey: ["team", "requests", status ?? "all"],
    queryFn: async () => call(lists.requests.$get({ query: status ? { status } : {} })),
  });

export const teamGroupsQuery = queryOptions({
  queryKey: ["team", "groups"],
  queryFn: async () => call(lists.groups.$get()),
});

export const teamConversationsQuery = (filter: TeamConversationFilter) =>
  queryOptions({
    queryKey: ["team", "conversations", filter],
    queryFn: async () => call(lists.conversations.$get({ query: filter })),
  });

export const teamReportsQuery = queryOptions({
  queryKey: ["team", "reports"],
  queryFn: async () => call(lists.reports.$get()),
});
