import { useNavigate } from "@tanstack/react-router";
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
import useCreateKnowledgeBase from "@/hooks/mutations/knowledge/use-create-knowledge-base";
import { toast } from "@/lib/toast";

type KnowledgeBaseCreateDialogProps = {
  workspaceId: string;
  open: boolean;
  onClose: () => void;
};

export default function KnowledgeBaseCreateDialog({
  workspaceId,
  open,
  onClose,
}: KnowledgeBaseCreateDialogProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const createBase = useCreateKnowledgeBase();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const handleClose = () => {
    if (createBase.isPending) return;
    setName("");
    setDescription("");
    onClose();
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    createBase.mutate(
      { workspaceId, name: trimmed, description: description.trim() },
      {
        onSuccess: (base) => {
          handleClose();
          toast.success(t("knowledge:base.created"));
          void navigate({
            to: "/dashboard/workspace/$workspaceId/knowledge/$baseId",
            params: { workspaceId, baseId: base.id },
          });
        },
        onError: (error) => {
          toast.error(
            error instanceof Error
              ? error.message
              : t("knowledge:errors.createBaseFailed"),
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
            {t("knowledge:base.createTitle")}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t("knowledge:empty.description")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3 px-3 pt-2">
            <Input
              unstyled
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoFocus
              placeholder={t("knowledge:base.namePlaceholder")}
              className="w-full [&_[data-slot=input]]:h-auto [&_[data-slot=input]]:px-0 [&_[data-slot=input]]:py-2 [&_[data-slot=input]]:font-semibold [&_[data-slot=input]]:text-2xl [&_[data-slot=input]]:leading-tight [&_[data-slot=input]]:tracking-tight [&_[data-slot=input]]:text-foreground [&_[data-slot=input]]:placeholder:text-muted-foreground [&_[data-slot=input]]:outline-none"
              required
            />
            <Input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={t("knowledge:base.descriptionPlaceholder")}
              className="h-8"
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
              loading={createBase.isPending}
            >
              {t("knowledge:base.create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
