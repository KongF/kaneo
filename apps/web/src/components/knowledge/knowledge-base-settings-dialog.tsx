import { Trash2, UserPlus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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
import useAddKnowledgeMember from "@/hooks/mutations/knowledge/use-add-knowledge-member";
import useRemoveKnowledgeMember from "@/hooks/mutations/knowledge/use-remove-knowledge-member";
import useUpdateKnowledgeBase from "@/hooks/mutations/knowledge/use-update-knowledge-base";
import useUpdateKnowledgeMember from "@/hooks/mutations/knowledge/use-update-knowledge-member";
import useKnowledgeBase from "@/hooks/queries/knowledge/use-knowledge-base";
import useKnowledgeMembers from "@/hooks/queries/knowledge/use-knowledge-members";
import useGetWorkspaceUsers from "@/hooks/queries/workspace-users/use-get-workspace-users";
import { toast } from "@/lib/toast";

type KnowledgeVisibility = "workspace" | "members" | "private";
type KnowledgeMemberRole = "viewer" | "editor" | "admin";

const visibilityOptions: KnowledgeVisibility[] = [
  "workspace",
  "members",
  "private",
];
const roleOptions: KnowledgeMemberRole[] = ["admin", "editor", "viewer"];

type KnowledgeBaseSettingsDialogProps = {
  workspaceId: string;
  baseId: string;
  open: boolean;
  onClose: () => void;
};

export default function KnowledgeBaseSettingsDialog({
  workspaceId,
  baseId,
  open,
  onClose,
}: KnowledgeBaseSettingsDialogProps) {
  const { t } = useTranslation();
  const { data: baseData } = useKnowledgeBase(baseId);
  const { data: members = [] } = useKnowledgeMembers(baseId, open);
  const { data: workspaceMembers = [] } = useGetWorkspaceUsers({
    workspaceId,
  });

  const updateBase = useUpdateKnowledgeBase();
  const addMember = useAddKnowledgeMember();
  const updateMember = useUpdateKnowledgeMember();
  const removeMember = useRemoveKnowledgeMember();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] =
    useState<KnowledgeVisibility>("workspace");
  const [newMemberId, setNewMemberId] = useState("");
  const [newMemberRole, setNewMemberRole] =
    useState<KnowledgeMemberRole>("viewer");

  useEffect(() => {
    if (!open || !baseData) return;
    setName(baseData.base.name);
    setDescription(baseData.base.description);
    setVisibility(baseData.base.visibility);
  }, [open, baseData]);

  const memberIds = useMemo(
    () => new Set(members.map((member) => member.userId)),
    [members],
  );

  const availableUsers = useMemo(
    () =>
      workspaceMembers.flatMap((member) => {
        const id = member.user?.id;
        if (!id || memberIds.has(id)) return [];
        return [
          {
            id,
            label: member.user?.name || member.user?.email || id,
          },
        ];
      }),
    [workspaceMembers, memberIds],
  );

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    updateBase.mutate(
      {
        baseId,
        workspaceId,
        body: {
          name: name.trim(),
          description: description.trim(),
          visibility,
        },
      },
      {
        onSuccess: () => toast.success(t("knowledge:settings.saved")),
        onError: (error) =>
          toast.error(
            error instanceof Error
              ? error.message
              : t("knowledge:errors.updateBaseFailed"),
          ),
      },
    );
  };

  const handleAddMember = () => {
    if (!newMemberId) return;
    addMember.mutate(
      {
        baseId,
        workspaceId,
        body: { userId: newMemberId, role: newMemberRole },
      },
      {
        onSuccess: () => setNewMemberId(""),
        onError: (error) =>
          toast.error(
            error instanceof Error
              ? error.message
              : t("knowledge:errors.addMemberFailed"),
          ),
      },
    );
  };

  const handleChangeRole = (userId: string, role: KnowledgeMemberRole) => {
    updateMember.mutate(
      { baseId, workspaceId, userId, body: { role } },
      {
        onError: (error) =>
          toast.error(
            error instanceof Error
              ? error.message
              : t("knowledge:errors.updateMemberFailed"),
          ),
      },
    );
  };

  const handleRemoveMember = (userId: string) => {
    if (!window.confirm(t("knowledge:settings.removeMemberConfirm"))) return;
    removeMember.mutate(
      { baseId, workspaceId, userId },
      {
        onError: (error) =>
          toast.error(
            error instanceof Error
              ? error.message
              : t("knowledge:errors.removeMemberFailed"),
          ),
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
          <DialogTitle>{t("knowledge:settings.title")}</DialogTitle>
          <DialogDescription>
            {t("knowledge:settings.description")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4 px-6">
          <div className="space-y-1">
            <label
              htmlFor="knowledge-base-name"
              className="font-medium text-sm"
            >
              {t("knowledge:settings.name")}
            </label>
            <Input
              id="knowledge-base-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={t("knowledge:base.namePlaceholder")}
              className="h-8"
              required
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="knowledge-base-description"
              className="font-medium text-sm"
            >
              {t("knowledge:settings.descriptionLabel")}
            </label>
            <Input
              id="knowledge-base-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={t("knowledge:base.descriptionPlaceholder")}
              className="h-8"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="knowledge-base-visibility"
              className="font-medium text-sm"
            >
              {t("knowledge:settings.visibility")}
            </label>
            <select
              id="knowledge-base-visibility"
              value={visibility}
              onChange={(event) =>
                setVisibility(event.target.value as KnowledgeVisibility)
              }
              className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm"
            >
              {visibilityOptions.map((option) => (
                <option key={option} value={option}>
                  {t(`knowledge:visibility.${option}`)}
                </option>
              ))}
            </select>
            <p className="text-muted-foreground text-xs">
              {t("knowledge:settings.visibilityHint")}
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              {t("common:actions.cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={!name.trim() || updateBase.isPending}
              loading={updateBase.isPending}
            >
              {t("knowledge:settings.save")}
            </Button>
          </DialogFooter>
        </form>

        <div className="space-y-3 border-border border-t px-6 py-4">
          <div>
            <p className="font-medium text-sm">
              {t("knowledge:settings.members")}
            </p>
            <p className="text-muted-foreground text-xs">
              {t("knowledge:settings.membersHint")}
            </p>
          </div>

          <div className="space-y-1">
            {members.map((member) => {
              const isCreator = member.userId === baseData?.base.createdBy;
              return (
                <div
                  key={member.userId}
                  className="flex items-center gap-2 rounded-md border border-border/60 px-2 py-1.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">
                      {member.name || member.email}
                      {isCreator ? (
                        <span className="ml-1.5 text-[11px] text-muted-foreground">
                          {t("knowledge:settings.creator")}
                        </span>
                      ) : null}
                    </p>
                    <p className="truncate text-muted-foreground text-xs">
                      {member.email}
                    </p>
                  </div>
                  <select
                    value={member.role}
                    disabled={isCreator || updateMember.isPending}
                    onChange={(event) =>
                      handleChangeRole(
                        member.userId,
                        event.target.value as KnowledgeMemberRole,
                      )
                    }
                    aria-label={t("knowledge:settings.role")}
                    className="rounded-md border border-border bg-background px-2 py-1 text-xs disabled:opacity-60"
                  >
                    {roleOptions.map((role) => (
                      <option key={role} value={role}>
                        {t(`knowledge:settings.roles.${role}`)}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    disabled={isCreator || removeMember.isPending}
                    aria-label={t("knowledge:settings.removeMember")}
                    title={t("knowledge:settings.removeMember")}
                    onClick={() => handleRemoveMember(member.userId)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              );
            })}
            {members.length === 0 ? (
              <p className="text-muted-foreground text-xs">
                {t("knowledge:settings.noMembers")}
              </p>
            ) : null}
          </div>

          {availableUsers.length > 0 ? (
            <div className="flex items-center gap-1.5">
              <select
                value={newMemberId}
                onChange={(event) => setNewMemberId(event.target.value)}
                aria-label={t("knowledge:settings.addMember")}
                className="min-w-0 flex-1 rounded-md border border-border bg-background px-2 py-1.5 text-sm"
              >
                <option value="">
                  {t("knowledge:settings.memberPlaceholder")}
                </option>
                {availableUsers.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.label}
                  </option>
                ))}
              </select>
              <select
                value={newMemberRole}
                onChange={(event) =>
                  setNewMemberRole(event.target.value as KnowledgeMemberRole)
                }
                aria-label={t("knowledge:settings.role")}
                className="rounded-md border border-border bg-background px-2 py-1.5 text-sm"
              >
                {roleOptions.map((role) => (
                  <option key={role} value={role}>
                    {t(`knowledge:settings.roles.${role}`)}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1"
                disabled={!newMemberId || addMember.isPending}
                loading={addMember.isPending}
                onClick={handleAddMember}
              >
                <UserPlus className="size-3.5" />
                {t("knowledge:settings.addMember")}
              </Button>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
