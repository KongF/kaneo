import { useNavigate } from "@tanstack/react-router";
import { History, Link2, Save, Share2, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import CommentEditor from "@/components/activity/comment-editor";
import KnowledgeDocumentAside from "@/components/knowledge/knowledge-document-aside";
import KnowledgeDocumentComments from "@/components/knowledge/knowledge-document-comments";
import KnowledgeDocumentHistoryDialog from "@/components/knowledge/knowledge-document-history-dialog";
import KnowledgeShareDialog from "@/components/knowledge/knowledge-share-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import useDeleteKnowledgeDocument from "@/hooks/mutations/knowledge/use-delete-knowledge-document";
import useRecordKnowledgeDocumentView from "@/hooks/mutations/knowledge/use-record-knowledge-document-view";
import useUpdateKnowledgeDocument from "@/hooks/mutations/knowledge/use-update-knowledge-document";
import useKnowledgeBase from "@/hooks/queries/knowledge/use-knowledge-base";
import useKnowledgeDocument from "@/hooks/queries/knowledge/use-knowledge-document";
import { countContentWords, extractOutline } from "@/lib/knowledge-content";
import { uploadKnowledgeAsset } from "@/lib/upload-knowledge-asset";
import { toast } from "@/lib/toast";

function parseTags(value: string) {
  return [
    ...new Set(
      value
        .split(/[,，]/)
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ];
}

type KnowledgeDocumentEditorProps = {
  workspaceId: string;
  baseId: string;
  documentId: string;
};

export default function KnowledgeDocumentEditor({
  workspaceId,
  baseId,
  documentId,
}: KnowledgeDocumentEditorProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    data: document,
    isLoading,
    isError,
  } = useKnowledgeDocument(documentId);
  const { data: baseData } = useKnowledgeBase(baseId);
  const role = baseData?.role;
  const canUpdate = role === "admin" || role === "editor";
  const canDelete = canUpdate;
  const canShare = canUpdate;

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [folderId, setFolderId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const loadedDocumentIdRef = useRef<string | null>(null);
  const recordedViewRef = useRef<string | null>(null);
  const revisionRef = useRef(0);
  const editorBodyRef = useRef<HTMLDivElement>(null);
  const userInteractedRef = useRef(false);

  const updateDocument = useUpdateKnowledgeDocument();
  const deleteDocument = useDeleteKnowledgeDocument();
  const recordView = useRecordKnowledgeDocumentView(workspaceId);

  const recordViewRef = useRef(recordView.mutate);
  recordViewRef.current = recordView.mutate;

  useEffect(() => {
    const id = document?.id;
    if (!id || recordedViewRef.current === id) return;
    recordedViewRef.current = id;
    recordViewRef.current(id);
  }, [document?.id]);

  useEffect(() => {
    if (!document || loadedDocumentIdRef.current === document.id) return;
    loadedDocumentIdRef.current = document.id;
    setTitle(document.title);
    setContent(document.content);
    setTagsInput(document.tags.join(", "));
    setFolderId(document.folderId);
    revisionRef.current = 0;
    userInteractedRef.current = false;
    setDirty(false);
  }, [document]);

  const handleRestored = (restored: {
    id: string;
    title: string;
    content: string;
    tags: string[];
    folderId: string | null;
  }) => {
    loadedDocumentIdRef.current = restored.id;
    setTitle(restored.title);
    setContent(restored.content);
    setTagsInput(restored.tags.join(", "));
    setFolderId(restored.folderId);
    revisionRef.current = 0;
    userInteractedRef.current = false;
    setDirty(false);
  };

  const handleEditorInteracted = () => {
    userInteractedRef.current = true;
  };

  const handleContentChange = (value: string) => {
    // The editor can emit an empty value while it hydrates on page load.
    // Ignore those until the user actually interacts with the document.
    if (!userInteractedRef.current) return;
    setContent(value);
    markDirty();
  };

  const markDirty = () => {
    if (!loadedDocumentIdRef.current) return;
    revisionRef.current += 1;
    if (!dirty) setDirty(true);
  };

  const handleSave = (showToast = true) => {
    if (updateDocument.isPending) return;
    const revision = revisionRef.current;

    updateDocument.mutate(
      {
        documentId,
        title: title.trim() || t("knowledge:tree.untitledDocument"),
        content,
        tags: parseTags(tagsInput),
        folderId,
      },
      {
        onSuccess: () => {
          if (revisionRef.current === revision) setDirty(false);
          if (showToast) toast.success(t("knowledge:editor.saved"));
        },
        onError: (error) => {
          toast.error(
            error instanceof Error
              ? error.message
              : t("knowledge:errors.saveFailed"),
          );
        },
      },
    );
  };

  const saveRef = useRef(handleSave);
  saveRef.current = handleSave;

  useEffect(() => {
    if (!dirty || !canUpdate || updateDocument.isPending) return;
    const timer = setTimeout(() => saveRef.current(false), 1500);
    return () => clearTimeout(timer);
  }, [
    dirty,
    canUpdate,
    updateDocument.isPending,
    title,
    content,
    tagsInput,
    folderId,
  ]);

  const headings = useMemo(() => extractOutline(content), [content]);
  const wordCount = useMemo(() => countContentWords(content), [content]);

  const handleJumpHeading = (index: number) => {
    const nodes = editorBodyRef.current?.querySelectorAll("h1,h2,h3,h4,h5,h6");
    const node = nodes?.[index] as HTMLElement | undefined;
    node?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleDelete = () => {
    if (!window.confirm(t("knowledge:editor.deleteConfirm"))) return;
    deleteDocument.mutate(
      { documentId, baseId },
      {
        onSuccess: () => {
          toast.success(t("knowledge:editor.deleted"));
          void navigate({
            to: "/dashboard/workspace/$workspaceId/knowledge/$baseId",
            params: { workspaceId, baseId },
          });
        },
        onError: (error) => {
          toast.error(
            error instanceof Error
              ? error.message
              : t("knowledge:errors.deleteFailed"),
          );
        },
      },
    );
  };

  if (isLoading && !document) {
    return (
      <div className="space-y-3 p-6">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !document) {
    return (
      <p role="alert" className="p-6 text-muted-foreground text-sm">
        {t("knowledge:errors.loadDocumentFailed")}
      </p>
    );
  }

  return (
    <div className="flex h-full min-h-0">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-border border-b px-5 py-3">
          <input
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              markDirty();
            }}
            readOnly={!canUpdate}
            placeholder={t("knowledge:editor.titlePlaceholder")}
            aria-label={t("knowledge:editor.titlePlaceholder")}
            className="min-w-0 flex-1 bg-transparent font-semibold text-xl outline-none placeholder:text-muted-foreground"
          />
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("knowledge:history.title")}
              title={t("knowledge:history.title")}
              onClick={() => setHistoryOpen(true)}
            >
              <History className="size-4" />
            </Button>
            {canUpdate ? (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("knowledge:editor.save")}
                title={t("knowledge:editor.save")}
                disabled={!dirty || updateDocument.isPending}
                onClick={() => handleSave()}
              >
                <Save className="size-4" />
              </Button>
            ) : null}
            {canShare ? (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("knowledge:shareDialog.title")}
                title={t("knowledge:shareDialog.title")}
                onClick={() => setShareOpen(true)}
              >
                <Share2
                  className={
                    document.shareToken ? "size-4 text-emerald-600" : "size-4"
                  }
                />
              </Button>
            ) : null}
            {canDelete ? (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("knowledge:editor.delete")}
                title={t("knowledge:editor.delete")}
                disabled={deleteDocument.isPending}
                onClick={handleDelete}
              >
                <Trash2 className="size-4" />
              </Button>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2 px-5 pt-3">
          <input
            value={tagsInput}
            onChange={(event) => {
              setTagsInput(event.target.value);
              markDirty();
            }}
            readOnly={!canUpdate}
            placeholder={t("knowledge:editor.tagsPlaceholder")}
            aria-label={t("knowledge:editor.tagsPlaceholder")}
            className="min-w-0 flex-1 bg-transparent text-muted-foreground text-xs outline-none placeholder:text-muted-foreground/70"
          />
          {canUpdate && baseData ? (
            <select
              value={folderId ?? ""}
              onChange={(event) => {
                setFolderId(event.target.value || null);
                markDirty();
              }}
              aria-label={t("knowledge:editor.folder")}
              className="rounded-md border border-border bg-background px-2 py-1 text-xs"
            >
              <option value="">{t("knowledge:editor.rootFolder")}</option>
              {baseData.folders.map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.name}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        <div
          ref={editorBodyRef}
          className="min-h-0 flex-1 overflow-y-auto px-5 py-4"
          onPointerDownCapture={handleEditorInteracted}
          onKeyDownCapture={handleEditorInteracted}
          onFocusCapture={handleEditorInteracted}
        >
          <CommentEditor
            value={content}
            onChange={handleContentChange}
            readOnly={!canUpdate}
            placeholder={t("knowledge:editor.contentPlaceholder")}
            uploadAsset={(file) => uploadKnowledgeAsset(documentId, file)}
            contentClassName="min-h-[45vh]"
          />
          <KnowledgeDocumentComments
            documentId={documentId}
            canComment={canUpdate}
            canModerate={role === "admin"}
          />
        </div>

        <div className="flex items-center justify-between px-5 pb-3 text-[11px] text-muted-foreground">
          <span>
            {updateDocument.isPending
              ? t("knowledge:editor.saving")
              : dirty
                ? t("knowledge:editor.unsaved")
                : t("knowledge:editor.savedState")}
          </span>
          {document.shareToken ? (
            <button
              type="button"
              className="flex items-center gap-1 transition-colors hover:text-foreground"
              onClick={() => setShareOpen(true)}
            >
              <Link2 className="size-3" />
              {t("knowledge:editor.shared")}
            </button>
          ) : null}
        </div>
      </div>
      <KnowledgeDocumentAside
        headings={headings}
        wordCount={wordCount}
        createdAt={document.createdAt}
        updatedAt={document.updatedAt}
        createdByName={document.createdByName}
        updatedByName={document.updatedByName}
        onJumpHeading={handleJumpHeading}
      />
      <KnowledgeShareDialog
        documentId={documentId}
        baseId={baseId}
        shareToken={document.shareToken}
        open={shareOpen}
        onClose={() => setShareOpen(false)}
      />
      <KnowledgeDocumentHistoryDialog
        documentId={documentId}
        open={historyOpen}
        canRestore={canUpdate}
        onClose={() => setHistoryOpen(false)}
        onRestored={handleRestored}
      />
    </div>
  );
}
