import {
  Copy,
  ExternalLink,
  Globe2,
  Link2,
  Lock,
  RefreshCw,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import useSetKnowledgeShare from "@/hooks/mutations/knowledge/use-set-knowledge-share";
import { toast } from "@/lib/toast";

type KnowledgeShareDialogProps = {
  documentId: string;
  baseId: string;
  shareToken: string | null;
  open: boolean;
  onClose: () => void;
};

export default function KnowledgeShareDialog({
  documentId,
  baseId,
  shareToken,
  open,
  onClose,
}: KnowledgeShareDialogProps) {
  const { t } = useTranslation();
  const shareDocument = useSetKnowledgeShare();
  const shareUrl = shareToken
    ? `${window.location.origin}/knowledge-share/${shareToken}`
    : "";

  const handleCopy = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    toast.success(t("knowledge:share.linkCopied"));
  };

  const handleEnable = () => {
    shareDocument.mutate(
      { documentId, baseId, enabled: true },
      {
        onSuccess: () => toast.success(t("knowledge:shareDialog.enabledToast")),
        onError: (error) => {
          toast.error(
            error instanceof Error
              ? error.message
              : t("knowledge:errors.shareFailed"),
          );
        },
      },
    );
  };

  const handleDisable = () => {
    if (!window.confirm(t("knowledge:shareDialog.disableConfirm"))) return;
    shareDocument.mutate(
      { documentId, baseId, enabled: false },
      {
        onSuccess: () =>
          toast.success(t("knowledge:shareDialog.disabledToast")),
        onError: (error) => {
          toast.error(
            error instanceof Error
              ? error.message
              : t("knowledge:errors.shareFailed"),
          );
        },
      },
    );
  };

  const handleRegenerate = () => {
    if (!window.confirm(t("knowledge:shareDialog.regenerateConfirm"))) return;
    shareDocument.mutate(
      { documentId, baseId, regenerate: true },
      {
        onSuccess: () =>
          toast.success(t("knowledge:shareDialog.regeneratedToast")),
        onError: (error) => {
          toast.error(
            error instanceof Error
              ? error.message
              : t("knowledge:errors.shareFailed"),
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
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("knowledge:shareDialog.title")}</DialogTitle>
          <DialogDescription>
            {t("knowledge:shareDialog.description")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-lg border border-border p-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
              {shareToken ? (
                <Globe2 className="size-4 text-emerald-600" />
              ) : (
                <Lock className="size-4 text-muted-foreground" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-sm">
                {shareToken
                  ? t("knowledge:shareDialog.on")
                  : t("knowledge:shareDialog.off")}
              </p>
              <p className="text-muted-foreground text-xs">
                {shareToken
                  ? t("knowledge:shareDialog.onDescription")
                  : t("knowledge:shareDialog.offDescription")}
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] ${
                shareToken
                  ? "bg-emerald-500/10 text-emerald-600"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {shareToken
                ? t("knowledge:shareDialog.public")
                : t("knowledge:shareDialog.private")}
            </span>
          </div>

          {shareToken ? (
            <>
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={shareUrl}
                  onFocus={(event) => event.currentTarget.select()}
                  className="h-9 font-mono text-xs"
                  aria-label={t("knowledge:shareDialog.linkLabel")}
                />
                <Button
                  variant="outline"
                  size="icon"
                  className="size-9 shrink-0"
                  aria-label={t("knowledge:shareDialog.copy")}
                  title={t("knowledge:shareDialog.copy")}
                  onClick={handleCopy}
                >
                  <Copy className="size-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-9 shrink-0"
                  aria-label={t("knowledge:shareDialog.open")}
                  title={t("knowledge:shareDialog.open")}
                  onClick={() =>
                    window.open(shareUrl, "_blank", "noopener,noreferrer")
                  }
                >
                  <ExternalLink className="size-4" />
                </Button>
              </div>

              <div className="flex items-center justify-between gap-2 border-border border-t pt-3">
                <Button
                  variant="ghost"
                  size="xs"
                  disabled={shareDocument.isPending}
                  onClick={handleDisable}
                >
                  {t("knowledge:shareDialog.disable")}
                </Button>
                <Button
                  variant="outline"
                  size="xs"
                  className="gap-1"
                  disabled={shareDocument.isPending}
                  loading={shareDocument.isPending}
                  onClick={handleRegenerate}
                >
                  <RefreshCw className="size-3.5" />
                  {t("knowledge:shareDialog.regenerate")}
                </Button>
              </div>
            </>
          ) : (
            <Button
              className="w-full gap-1.5"
              size="sm"
              loading={shareDocument.isPending}
              disabled={shareDocument.isPending}
              onClick={handleEnable}
            >
              <Link2 className="size-4" />
              {t("knowledge:shareDialog.enable")}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
