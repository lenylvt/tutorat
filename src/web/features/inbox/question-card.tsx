import { MessageCircleIcon } from "@/web/lib/icons";

import { FileRow } from "@/web/features/files";
import { formatAgo, formatDateTime } from "@/web/lib/format";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";
import { Card, CardPanel } from "@/web/lib/ui/card";

import type { InboxQuestion } from "./inbox-query";
import { useAnswerQuestion, useDeclineRequest } from "./use-inbox-actions";

/** A question to answer by chat: who asks, on what, and the question itself. */
export function QuestionCard({ question }: { question: InboxQuestion }) {
  const answer = useAnswerQuestion();
  const decline = useDeclineRequest();

  return (
    <Card>
      <CardPanel className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium">{question.studentName}</span>
          {question.classCode && (
            <span className="text-muted-foreground">{question.classCode}</span>
          )}
          {question.isForMe && <Badge variant="success">Vous a choisi</Badge>}
          <span className="ms-auto text-muted-foreground text-sm">
            {formatAgo(question.askedAt)}
          </span>
        </div>
        <p className="text-muted-foreground text-sm">
          {question.subjectName} · {question.chapterTitle}
          {question.exclusiveUntil &&
            ` · réservée pour vous jusqu’au ${formatDateTime(question.exclusiveUntil)}`}
        </p>
        <blockquote className="whitespace-pre-wrap rounded-xl bg-muted px-4 py-3">
          {question.question}
        </blockquote>
        {question.files.length > 0 && (
          <div className="flex flex-col divide-y">
            {question.files.map((file) => (
              <FileRow file={file} key={file.id} />
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2 max-sm:*:flex-1">
          <Button disabled={answer.isPending} onClick={() => answer.mutate(question.id)}>
            <MessageCircleIcon aria-hidden="true" />
            Répondre par chat
          </Button>
          <Button
            aria-label={`Laisser la question de ${question.studentName}`}
            onClick={() => decline.mutate(question.id)}
            variant="ghost"
          >
            Pas pour moi
          </Button>
        </div>
      </CardPanel>
    </Card>
  );
}
