import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import useCreateKnowledgeFolder from "@/hooks/mutations/knowledge/use-create-knowledge-folder";
import { toast } from "@/lib/toast";

type KnowledgeFolderCreateDialogProps = {
  baseId: string;
  open: boolean;
  onClose: () => void;
};

export default function KnowledgeFolderCreateDialog({
  baseId,
  open,
  onClose,
}: KnowledgeFolderCreateDialogProps) {
  const { t } = useTranslation();
  const createFolder = useCreateKnowledgeFolder();
  const [name, setName] = useState("");

  const handleClose = () => {
    if (createFolder.isPending) return;
    setName("");
    onClose();
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    createFolder.mutate(
      { baseId, name: trimmed },
      {
        onSuccess: () => {
          handleClose();
          toast.success(t("knowledge:tree.folderCreated"));
        },
        onError: (error) => {
          toast.error(
            error instanceof Error
              ? error.message
              : t("knowledge:errors.createFolderFailed"),
          );
        },
      },
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) handleClose();
      }}
    >
      <DialogContent className="max-w-md" showCloseButton={false}>
        <DialogHeader className="gap-1.5 px-3 pt-4 pb-1">
          <DialogTitle className="font-medium text-muted-foreground text-xs tracking-wide">
            {t("knowledge:tree.createFolderTitle")}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t("knowledge:tree.folderNamePrompt")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="px-3 pt-2">
            <Input
              unstyled
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoFocus
              placeholder={t("knowledge:tree.folderNamePlaceholder")}
              className="w-full [&_[data-slot=input]]:h-auto [&_[data-slot=input]]:px-0 [&_[data-slot=input]]:py-2 [&_[data-slot=input]]:font-semibold [&_[data-slot=input]]:text-xl [&_[data-slot=input]]:leading-tight [&_[data-slot=input]]:tracking-tight [&_[data-slot=input]]:text-foreground [&_[data-slot=input]]:placeholder:text-muted-foreground [&_[data-slot=input]]:outline-none"
              required
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              onClick={handleClose}
              variant="outline"
              size="sm"
              className="border-border text-foreground hover:bg-accent"
            >
              {t("knowledge:base.cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={!name.trim()}
              loading={createFolder.isPending}
            >
              {t("knowledge:base.create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
