import { useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  FileText,
  FolderPlus,
  Plus,
  Search,
  Settings,
  Star,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import WorkspaceLayout from "@/components/common/workspace-layout";
import KnowledgeBaseSettingsDialog from "@/components/knowledge/knowledge-base-settings-dialog";
import KnowledgeFolderCreateDialog from "@/components/knowledge/knowledge-folder-create-dialog";
import KnowledgeFolderTree, {
  type KnowledgeFolderItem,
  type KnowledgeReorderPayload,
} from "@/components/knowledge/knowledge-folder-tree";
import PageTitle from "@/components/page-title";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import useCreateKnowledgeDocument from "@/hooks/mutations/knowledge/use-create-knowledge-document";
import useDeleteKnowledgeFolder from "@/hooks/mutations/knowledge/use-delete-knowledge-folder";
import useReorderKnowledge from "@/hooks/mutations/knowledge/use-reorder-knowledge";
import useSetKnowledgeBaseFavorite from "@/hooks/mutations/knowledge/use-set-knowledge-base-favorite";
import useUpdateKnowledgeFolder from "@/hooks/mutations/knowledge/use-update-knowledge-folder";
import useKnowledgeBase from "@/hooks/queries/knowledge/use-knowledge-base";
import useSearchKnowledgeDocuments from "@/hooks/queries/knowledge/use-search-knowledge-documents";
import { toast } from "@/lib/toast";

type KnowledgeBaseShellProps = {
  workspaceId: string;
  baseId: string;
  selectedDocumentId?: string;
  children: ReactNode;
};

export default function KnowledgeBaseShell({
  workspaceId,
  baseId,
  selectedDocumentId,
  children,
}: KnowledgeBaseShellProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data, isLoading, isError } = useKnowledgeBase(baseId);
  const role = data?.role;
  const canCreate = role === "admin" || role === "editor";
  const canManageBase = role === "admin";
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [folderOpen, setFolderOpen] = useState(false);

  const createDocument = useCreateKnowledgeDocument();
  const updateFolder = useUpdateKnowledgeFolder();
  const deleteFolder = useDeleteKnowledgeFolder();
  const reorderKnowledge = useReorderKnowledge();
  const setFavorite = useSetKnowledgeBaseFavorite();

  const [term, setTerm] = useState("");
  const [debouncedTerm, setDebouncedTerm] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedTerm(term), 250);
    return () => clearTimeout(timer);
  }, [term]);

  const { data: results, isFetching } = useSearchKnowledgeDocuments(
    workspaceId,
    debouncedTerm,
    baseId,
  );
  const searching = debouncedTerm.trim().length >= 2;

  const goToDocument = (documentId: string) => {
    void navigate({
      to: "/dashboard/workspace/$workspaceId/knowledge/$baseId/$documentId",
      params: { workspaceId, baseId, documentId },
    });
  };

  const handleCreateDocument = (folderId?: string | null) => {
    createDocument.mutate(
      {
        baseId,
        folderId: folderId ?? null,
        title: t("knowledge:tree.untitledDocument"),
      },
      {
        onSuccess: (document) => goToDocument(document.id),
        onError: (error) => {
          toast.error(
            error instanceof Error
              ? error.message
              : t("knowledge:errors.createDocumentFailed"),
          );
        },
      },
    );
  };

  const handleRenameFolder = (folder: KnowledgeFolderItem) => {
    const name = window.prompt(
      t("knowledge:tree.folderNamePrompt"),
      folder.name,
    );
    if (!name?.trim() || name.trim() === folder.name) return;
    updateFolder.mutate(
      { folderId: folder.id, name: name.trim() },
      {
        onError: (error) => {
          toast.error(
            error instanceof Error
              ? error.message
              : t("knowledge:errors.updateFolderFailed"),
          );
        },
      },
    );
  };

  const handleReorder = (payload: KnowledgeReorderPayload) => {
    reorderKnowledge.mutate(
      { baseId, body: payload },
      {
        onError: (error) => {
          toast.error(
            error instanceof Error
              ? error.message
              : t("knowledge:errors.reorderFailed"),
          );
        },
      },
    );
  };

  const handleDeleteFolder = (folder: KnowledgeFolderItem) => {
    if (!window.confirm(t("knowledge:tree.deleteFolderConfirm"))) return;
    deleteFolder.mutate(
      { folderId: folder.id, baseId },
      {
        onError: (error) => {
          toast.error(
            error instanceof Error
              ? error.message
              : t("knowledge:errors.deleteFolderFailed"),
          );
        },
      },
    );
  };

  const handleToggleFavorite = () => {
    const nextFavorite = !data?.base.favorite;
    setFavorite.mutate(
      { workspaceId, baseId, favorite: nextFavorite },
      {
        onSuccess: () =>
          toast.success(
            nextFavorite
              ? t("knowledge:favorite.added")
              : t("knowledge:favorite.removed"),
          ),
        onError: (error) => {
          toast.error(
            error instanceof Error
              ? error.message
              : t("knowledge:errors.favoriteFailed"),
          );
        },
      },
    );
  };

  if (isLoading && !data) {
    return (
      <WorkspaceLayout title={t("knowledge:pageTitle")}>
        <div className="space-y-2 p-4">
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-64 w-full" />
        </div>
      </WorkspaceLayout>
    );
  }

  if (isError || !data) {
    return (
      <WorkspaceLayout title={t("knowledge:pageTitle")}>
        <p role="alert" className="p-6 text-muted-foreground text-sm">
          {t("knowledge:errors.loadBaseFailed")}
        </p>
      </WorkspaceLayout>
    );
  }

  return (
    <>
      <PageTitle title={data.base.name} />
      <WorkspaceLayout
        title={data.base.name}
        headerActions={
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="xs"
              className="gap-1"
              onClick={() =>
                void navigate({
                  to: "/dashboard/workspace/$workspaceId/knowledge",
                  params: { workspaceId },
                })
              }
            >
              <ArrowLeft className="size-3.5" />
              {t("knowledge:backToBases")}
            </Button>
            {canManageBase ? (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("knowledge:settings.title")}
                title={t("knowledge:settings.title")}
                onClick={() => setSettingsOpen(true)}
              >
                <Settings className="size-4" />
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={
                data.base.favorite
                  ? t("knowledge:favorite.remove")
                  : t("knowledge:favorite.add")
              }
              title={
                data.base.favorite
                  ? t("knowledge:favorite.remove")
                  : t("knowledge:favorite.add")
              }
              disabled={setFavorite.isPending}
              onClick={handleToggleFavorite}
            >
              <Star
                className={
                  data.base.favorite
                    ? "size-4 fill-current text-amber-500"
                    : "size-4"
                }
              />
            </Button>
            {canCreate ? (
              <>
                <Button
                  variant="outline"
                  size="xs"
                  className="gap-1"
                  onClick={() => setFolderOpen(true)}
                >
                  <FolderPlus className="size-3.5" />
                  {t("knowledge:newFolder")}
                </Button>
                <Button
                  variant="outline"
                  size="xs"
                  className="gap-1"
                  disabled={createDocument.isPending}
                  onClick={() => handleCreateDocument(null)}
                >
                  <Plus className="size-3.5" />
                  {t("knowledge:newDocument")}
                </Button>
              </>
            ) : null}
          </div>
        }
      >
        <div className="flex h-full min-h-0">
          <aside className="flex w-64 shrink-0 flex-col border-border border-r">
            <div className="relative p-2">
              <Search className="pointer-events-none absolute top-1/2 left-4 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder={t("knowledge:tree.searchPlaceholder")}
                aria-label={t("knowledge:tree.searchPlaceholder")}
                className="h-8 pl-7 text-sm"
              />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-2 pt-0">
              {searching ? (
                <div className="space-y-1">
                  {isFetching && !results ? (
                    <p className="px-1.5 py-2 text-muted-foreground text-xs">
                      {t("knowledge:tree.searching")}
                    </p>
                  ) : !results?.length ? (
                    <p className="px-1.5 py-2 text-muted-foreground text-xs">
                      {t("knowledge:tree.noResults")}
                    </p>
                  ) : (
                    results.map((result) => (
                      <button
                        key={result.id}
                        type="button"
                        onClick={() => goToDocument(result.id)}
                        className="block w-full rounded-md px-1.5 py-1.5 text-left hover:bg-accent/60"
                      >
                        <span className="flex items-center gap-1.5 text-sm">
                          <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                          <span className="truncate font-medium">
                            {result.title}
                          </span>
                        </span>
                        {result.snippet ? (
                          <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                            {result.snippet}
                          </span>
                        ) : null}
                      </button>
                    ))
                  )}
                </div>
              ) : data.folders.length === 0 && data.documents.length === 0 ? (
                <p className="px-1.5 py-2 text-muted-foreground text-xs">
                  {t("knowledge:tree.empty")}
                </p>
              ) : (
                <KnowledgeFolderTree
                  workspaceId={workspaceId}
                  folders={data.folders}
                  documents={data.documents}
                  selectedDocumentId={selectedDocumentId}
                  canCreate={canCreate}
                  canManage={canCreate}
                  onCreateDocument={handleCreateDocument}
                  onRenameFolder={handleRenameFolder}
                  onDeleteFolder={handleDeleteFolder}
                  onReorder={handleReorder}
                />
              )}
            </div>
          </aside>
          <div className="min-w-0 flex-1 overflow-y-auto">{children}</div>
        </div>
      </WorkspaceLayout>
      <KnowledgeBaseSettingsDialog
        workspaceId={workspaceId}
        baseId={baseId}
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
      <KnowledgeFolderCreateDialog
        baseId={baseId}
        open={folderOpen}
        onClose={() => setFolderOpen(false)}
      />
    </>
  );
}
