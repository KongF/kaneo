import { Link } from "@tanstack/react-router";
import {
  BookOpen,
  Clock,
  FileText,
  Globe2,
  Lock,
  Plus,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import WorkspaceLayout from "@/components/common/workspace-layout";
import KnowledgeBaseCreateDialog from "@/components/knowledge/knowledge-base-create-dialog";
import PageTitle from "@/components/page-title";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import useDeleteKnowledgeBase from "@/hooks/mutations/knowledge/use-delete-knowledge-base";
import useKnowledgeBases from "@/hooks/queries/knowledge/use-knowledge-bases";
import useKnowledgeRecentDocuments from "@/hooks/queries/knowledge/use-knowledge-recent-documents";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { toast } from "@/lib/toast";

type KnowledgeBaseListProps = {
  workspaceId: string;
};

export default function KnowledgeBaseList({
  workspaceId,
}: KnowledgeBaseListProps) {
  const { t } = useTranslation();
  const { data: bases = [], isLoading } = useKnowledgeBases(workspaceId);
  const { data: recent = [] } = useKnowledgeRecentDocuments(workspaceId);
  const favoriteBases = bases.filter((base) => base.favorite);
  const { canCreateKnowledge, canDeleteKnowledge } = useWorkspacePermission();
  const canCreate = Boolean(canCreateKnowledge());
  const canDelete = Boolean(canDeleteKnowledge());

  const deleteBase = useDeleteKnowledgeBase();
  const [createOpen, setCreateOpen] = useState(false);

  const handleDelete = (baseId: string, baseName: string) => {
    if (!window.confirm(t("knowledge:base.deleteConfirm", { name: baseName })))
      return;
    deleteBase.mutate(baseId, {
      onSuccess: () => toast.success(t("knowledge:base.deleted")),
      onError: (error) => {
        toast.error(
          error instanceof Error
            ? error.message
            : t("knowledge:errors.deleteBaseFailed"),
        );
      },
    });
  };

  return (
    <>
      <PageTitle title={t("knowledge:pageTitle")} />
      <WorkspaceLayout
        title={t("knowledge:pageTitle")}
        headerActions={
          canCreate ? (
            <Button
              variant="outline"
              size="xs"
              className="gap-1"
              onClick={() => setCreateOpen(true)}
            >
              <Plus className="size-3.5" />
              {t("knowledge:newBase")}
            </Button>
          ) : null
        }
      >
        <div className="p-4">
          {favoriteBases.length > 0 ? (
            <section className="mb-5">
              <h2 className="mb-2 flex items-center gap-1.5 font-medium text-muted-foreground text-sm">
                <Star className="size-3.5 fill-current text-amber-500" />
                {t("knowledge:favorite.section")}
              </h2>
              <div className="flex flex-wrap gap-2">
                {favoriteBases.map((base) => (
                  <Link
                    key={base.id}
                    to="/dashboard/workspace/$workspaceId/knowledge/$baseId"
                    params={{ workspaceId, baseId: base.id }}
                    className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-sm transition-colors hover:bg-accent/40"
                  >
                    <BookOpen className="size-3.5 text-muted-foreground" />
                    <span className="max-w-[16rem] truncate">{base.name}</span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {recent.length > 0 ? (
            <section className="mb-5">
              <h2 className="mb-2 flex items-center gap-1.5 font-medium text-muted-foreground text-sm">
                <Clock className="size-3.5" />
                {t("knowledge:recent.title")}
              </h2>
              <div className="space-y-1">
                {recent.map((document) => (
                  <Link
                    key={document.id}
                    to="/dashboard/workspace/$workspaceId/knowledge/$baseId/$documentId"
                    params={{
                      workspaceId,
                      baseId: document.baseId,
                      documentId: document.id,
                    }}
                    className="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-sm transition-colors hover:bg-accent/40"
                  >
                    <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate">
                      {document.title || t("knowledge:tree.untitledDocument")}
                    </span>
                    <span className="ml-auto shrink-0 text-[11px] text-muted-foreground">
                      {document.baseName}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((row) => (
                <Skeleton key={row} className="h-28 w-full" />
              ))}
            </div>
          ) : bases.length === 0 ? (
            <Empty className="min-h-[50vh]">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <BookOpen />
                </EmptyMedia>
                <EmptyTitle>{t("knowledge:empty.title")}</EmptyTitle>
                <EmptyDescription>
                  {t("knowledge:empty.description")}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {bases.map((base) => (
                <div
                  key={base.id}
                  className="group relative rounded-lg border border-border p-3 transition-colors hover:bg-accent/40"
                >
                  <Link
                    to="/dashboard/workspace/$workspaceId/knowledge/$baseId"
                    params={{ workspaceId, baseId: base.id }}
                    className="block"
                  >
                    <span className="flex items-center gap-1.5 font-medium">
                      <BookOpen className="size-4 text-muted-foreground" />
                      <span className="truncate">{base.name}</span>
                      {base.favorite ? (
                        <Star className="size-3 shrink-0 fill-current text-amber-500" />
                      ) : null}
                    </span>
                    <span className="mt-1 block min-h-[18px] truncate text-muted-foreground text-xs">
                      {base.description || t("knowledge:base.noDescription")}
                    </span>
                    <span className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span>
                        {t("knowledge:base.documentCount", {
                          count: base.documentCount,
                        })}
                      </span>
                      <span className="flex items-center gap-1">
                        {base.visibility === "private" ? (
                          <Lock className="size-3" />
                        ) : base.visibility === "members" ? (
                          <Users className="size-3" />
                        ) : (
                          <Globe2 className="size-3" />
                        )}
                        {t(`knowledge:visibility.${base.visibility}`)}
                      </span>
                    </span>
                  </Link>
                  {canDelete ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-2 right-2 size-6 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                      aria-label={t("knowledge:base.delete")}
                      title={t("knowledge:base.delete")}
                      onClick={() => handleDelete(base.id, base.name)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      </WorkspaceLayout>
      <KnowledgeBaseCreateDialog
        workspaceId={workspaceId}
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />
    </>
  );
}
