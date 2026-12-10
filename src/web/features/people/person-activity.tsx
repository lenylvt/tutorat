import { LessonRow } from "@/web/features/lessons";
import { GroupLink } from "@/web/features/links";
import { ConversationRow } from "@/web/features/messages";
import { formatDateTime } from "@/web/lib/format";
import { Section } from "@/web/lib/screen/section";
import { Badge } from "@/web/lib/ui/badge";

import type { PersonFile } from "./people-queries";
import { Nothing } from "./nothing";

const REQUEST_STATUS = {
  open: { label: "En attente", variant: "info" },
  accepted: { label: "Acceptée", variant: "success" },
  cancelled: { label: "Annulée", variant: "secondary" },
} as const;

/** What the person does on the service: lessons, help requests, groups and chats. */
export function PersonActivity({ file }: { file: PersonFile }) {
  const { person } = file;

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
      <Section className="lg:col-span-2" isFlush title="Séances">
        {file.lessons.length === 0 && <Nothing>Aucune séance.</Nothing>}
        {file.lessons.map((lesson) => (
          <LessonRow key={lesson.id} lesson={lesson} />
        ))}
      </Section>
      <Section isFlush title="Demandes d’aide">
        {file.requests.length === 0 && <Nothing>Aucune demande.</Nothing>}
        {file.requests.map((request) => (
          <div className="flex items-center gap-2 px-4 py-3" key={request.id}>
            <span className="min-w-0 flex-1 truncate" title={request.chapterTitle}>
              {request.chapterTitle}
            </span>
            <Badge variant={REQUEST_STATUS[request.status].variant}>
              {REQUEST_STATUS[request.status].label}
            </Badge>
            <span className="shrink-0 text-muted-foreground text-sm tabular-nums">
              {formatDateTime(request.createdAt)}
            </span>
          </div>
        ))}
      </Section>
      <Section isFlush title="Groupes">
        {file.groups.length === 0 && <Nothing>Aucun groupe.</Nothing>}
        {file.groups.map((group) => (
          <div className="flex items-center gap-2 px-4 py-3" key={group.id}>
            <GroupLink id={group.id} name={group.name} />
            <Badge variant="outline">{group.tutorId === person.id ? "Tuteur" : "Membre"}</Badge>
          </div>
        ))}
      </Section>
      <Section className="lg:col-span-2" isFlush title="Conversations">
        {file.conversations.length === 0 && <Nothing>Aucune conversation.</Nothing>}
        {file.conversations.map((conversation) => (
          <ConversationRow conversation={conversation} isTeamView key={conversation.id} />
        ))}
      </Section>
    </div>
  );
}
