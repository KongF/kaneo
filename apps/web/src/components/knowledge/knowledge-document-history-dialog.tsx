import { History, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import MarkdownPreview from "@/components/knowledge/markdown-preview";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import useRestoreKnowledgeDocumentVersion from "@/hooks/mutations/knowledge/use-restore-knowledge-document-version";
import useKnowledgeDocumentVersions from "@/hooks/queries/knowledge/use-knowledge-document-versions";
import { toast } from "@/lib/toast";

type RestoredDocument = {
  id: string;
  title: string;
  content: string;
  tags: string[];
  folderId: string | null;
};

type KnowledgeDocumentHistoryDialogProps = {
  documentId: string;
  open: boolean;
  canRestore: boolean;
  onClose: () => void;
  onRestored: (document: RestoredDocument) => void;
};

function formatTimestamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export default function KnowledgeDocumentHistoryDialog({
  documentId,
  open,
  canRestore,
  onClose,
  onRestored,
}: KnowledgeDocumentHistoryDialogProps) {
  const { t } = useTranslation();
  const { data: versions = [], isLoading } = useKnowledgeDocumentVersions(
    documentId,
    open,
  );
  const restoreVersion = useRestoreKnowledgeDocumentVersion();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setSelectedId(null);
      return;
    }
    if (!selectedId && versions.length > 0) {
      setSelectedId(versions[0]?.id ?? null);
    }
  }, [open, selectedId, versions]);

  const selected =
    versions.find((version) => version.id === selectedId) ?? versions[0];

  const handleRestore = () => {
    if (!selected) return;
    if (!window.confirm(t("knowledge:history.restoreConfirm"))) return;
    restoreVersion.mutate(
      { documentId, versionId: selected.id },
      {
        onSuccess: (document) => {
          onRestored(document);
          toast.success(t("knowledge:history.restored"));
          onClose();
        },
        onError: (error) => {
          toast.error(
            error instanceof Error
              ? error.message
              : t("knowledge:errors.restoreVersionFailed"),
          );
        },
      },
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{t("knowledge:history.title")}</DialogTitle>
          <DialogDescription>
            {t("knowledge:history.description")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-h-[18rem] flex-1 border-border border-t">
          <div className="w-64 shrink-0 overflow-y-auto border-border border-r p-2">
            {isLoading ? (
              <p className="p-2 text-muted-foreground text-xs">
                {t("knowledge:history.loading")}
              </p>
            ) : versions.length === 0 ? (
              <p className="p-2 text-muted-foreground text-xs">
                {t("knowledge:history.empty")}
              </p>
            ) : (
              <div className="space-y-1">
                {versions.map((version) => (
                  <button
                    key={version.id}
                    type="button"
                    onClick={() => setSelectedId(version.id)}
                    className={`block w-full rounded-md px-2 py-1.5 text-left ${
                      selected?.id === version.id
                        ? "bg-accent text-accent-foreground"
                        : "hover:bg-accent/60"
                    }`}
                  >
                    <span className="block truncate font-medium text-sm">
                      {version.title || t("knowledge:tree.untitledDocument")}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {formatTimestamp(version.createdAt)}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {version.createdByName ||
                        t("knowledge:history.unknownAuthor")}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 overflow-y-auto p-4">
            {selected ? (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {selected.title || t("knowledge:tree.untitledDocument")}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {formatTimestamp(selected.createdAt)}
                      {" · "}
                      {selected.createdByName ||
                        t("knowledge:history.unknownAuthor")}
                    </p>
                  </div>
                  {canRestore ? (
                    <Button
                      size="xs"
                      className="shrink-0 gap-1"
                      disabled={restoreVersion.isPending}
                      loading={restoreVersion.isPending}
                      onClick={handleRestore}
                    >
                      <RotateCcw className="size-3.5" />
                      {t("knowledge:history.restore")}
                    </Button>
                  ) : null}
                </div>
                <MarkdownPreview content={selected.content} />
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
                <History className="mr-2 size-4" />
                {t("knowledge:history.empty")}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
