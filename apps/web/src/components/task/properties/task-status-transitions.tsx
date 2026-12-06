import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useUpdateTaskStatus } from "@/hooks/mutations/task/use-update-task-status";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { getColumnIcon } from "@/lib/column";
import { toast } from "@/lib/toast";
import type Task from "@/types/task";

type StatusTarget = {
  slug: string;
  name: string;
  icon?: string | null;
  isFinal: boolean;
};

type TaskStatusTransitionsProps = {
  task: Task;
  targets: StatusTarget[];
};

export function TaskStatusTransitions({
  task,
  targets,
}: TaskStatusTransitionsProps) {
  const { t } = useTranslation();
  const { mutateAsync: updateTaskStatus } = useUpdateTaskStatus();
  const { canUpdateTasks } = useWorkspacePermission();
  const [pending, setPending] = useState<string | null>(null);
  const groupRef = useRef<HTMLDivElement>(null);

  if (!canUpdateTasks()) return null;

  const change = async (slug: string) => {
    setPending(slug);
    try {
      await updateTaskStatus({ ...task, status: slug });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("tasks:popover.status.updateError"),
      );
    } finally {
      setPending(null);
    }
  };

  const focusFirst = () => {
    groupRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
  };

  return (
    <div className="rounded-lg border border-border/70 bg-muted/25 p-2">
      <button
        type="button"
        data-task-action="status"
        tabIndex={-1}
        aria-label={t("tasks:status.transitions")}
        onClick={focusFirst}
        className="sr-only"
      />
      <p className="px-1 pb-1.5 font-medium text-muted-foreground text-xs">
        {t("tasks:status.transitions")}
      </p>
      {targets.length ? (
        <div ref={groupRef} className="flex flex-wrap items-center gap-1">
          {targets.map((target) => (
            <Button
              key={target.slug}
              type="button"
              variant="outline"
              size="xs"
              disabled={pending !== null}
              onClick={() => void change(target.slug)}
            >
              {getColumnIcon(target.slug, target.isFinal, target.icon)}
              <span className="truncate">
                {t("tasks:status.transitionTo", { name: target.name })}
              </span>
            </Button>
          ))}
        </div>
      ) : (
        <span className="px-1 text-muted-foreground text-xs">
          {t("tasks:status.noTransitions")}
        </span>
      )}
    </div>
  );
}
