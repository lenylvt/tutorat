import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRightIcon, PlusIcon, UsersRoundIcon } from "@/web/lib/icons";

import { canTutor } from "@/shared/roles";
import { useViewer } from "@/web/features/session";
import { Page } from "@/web/lib/screen/page";
import { Section } from "@/web/lib/screen/section";
import { EmptyState, ErrorState, LoadingRows } from "@/web/lib/screen/status-views";
import { Badge } from "@/web/lib/ui/badge";
import { Button } from "@/web/lib/ui/button";

import { myGroupsQuery } from "./group-queries";

export function GroupsPage() {
  const viewer = useViewer();
  const groups = useQuery(myGroupsQuery);
  const isTutor = canTutor(viewer.roles) && viewer.tutorStatus === "active";

  const createButton = isTutor ? (
    <Button render={<Link to="/groupes/nouveau" />}>
      <PlusIcon aria-hidden="true" />
      Créer un groupe
    </Button>
  ) : undefined;

  return (
    <Page actions={createButton} title="Groupes">
      {groups.isPending && <LoadingRows count={3} />}
      {groups.isError && <ErrorState error={groups.error} onRetry={() => void groups.refetch()} />}
      {groups.data?.length === 0 && (
        <EmptyState
          action={createButton}
          description={
            isTutor
              ? "Suivez des élèves chaque semaine, au même créneau."
              : "Quand un tuteur vous invite dans un groupe, il apparaît ici."
          }
          icon={UsersRoundIcon}
          title="Aucun groupe"
        />
      )}
      {groups.data && groups.data.length > 0 && (
        <Section isFlush title="Mes groupes">
          {groups.data.map((group) => (
            <Link
              className="flex min-h-11 items-center gap-3 px-4 py-3 hover:bg-accent/50 focus-visible:bg-accent/50 focus-visible:outline-none"
              key={group.id}
              params={{ groupId: group.id }}
              to="/groupes/$groupId"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{group.name}</span>
                <span className="truncate text-muted-foreground text-sm">
                  {group.subjectName} ·{" "}
                  {group.myStatus === "tutor" ? "vous êtes le tuteur" : group.tutorName}
                </span>
              </span>
              {group.myStatus === "invited" && <Badge variant="info">Invitation</Badge>}
              <ChevronRightIcon aria-hidden="true" className="size-4 text-muted-foreground" />
            </Link>
          ))}
        </Section>
      )}
    </Page>
  );
}
