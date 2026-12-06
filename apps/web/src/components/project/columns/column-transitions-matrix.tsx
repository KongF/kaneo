import { Ban, Check } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ProjectColumn } from "@/components/project/columns/types";
import { errorMessage } from "@/components/project/error-message";
import { SettingsCard } from "@/components/settings/settings-card";
import { useUpdateColumn } from "@/hooks/mutations/column/use-update-column";
import { useGetColumns } from "@/hooks/queries/column/use-get-columns";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { cn } from "@/lib/cn";
import { getColumnIcon } from "@/lib/column";
import { toast } from "@/lib/toast";

type MatrixState = {
  restricted: boolean;
  slugs: string[];
};

function toState(column: ProjectColumn): MatrixState {
  return {
    restricted: column.transitionsRestricted ?? false,
    slugs: column.allowedTransitionSlugs ?? [],
  };
}

function stateKey(states: Map<string, MatrixState>, column: ProjectColumn) {
  return states.get(column.id) ?? toState(column);
}

export function ColumnTransitionsMatrix({ projectId }: { projectId: string }) {
  const { t } = useTranslation();
  const { data: columns = [] } = useGetColumns(projectId);
  const { mutateAsync: updateColumn } = useUpdateColumn();
  const { canUpdateProjects } = useWorkspacePermission();
  const canEdit = canUpdateProjects();
  const [states, setStates] = useState<Map<string, MatrixState>>(new Map());
  const [savingIds, setSavingIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setStates(new Map(columns.map((column) => [column.id, toState(column)])));
  }, [columns]);

  const toggle = async (source: ProjectColumn, target: ProjectColumn) => {
    if (!canEdit || source.id === target.id) return;

    const others = columns.filter((column) => column.id !== source.id);
    const current = stateKey(states, source);
    const effective = current.restricted
      ? current.slugs
      : others.map((column) => column.slug);
    const nextSlugs = effective.includes(target.slug)
      ? effective.filter((slug) => slug !== target.slug)
      : [...effective, target.slug];
    // Every column checked means "no restriction".
    const allAllowed = nextSlugs.length === others.length;
    const nextState: MatrixState = {
      restricted: !allAllowed,
      slugs: allAllowed ? [] : nextSlugs,
    };

    setStates((previous) => new Map(previous).set(source.id, nextState));
    setSavingIds((previous) => new Set(previous).add(source.id));
    try {
      await updateColumn({
        id: source.id,
        projectId,
        data: {
          transitionsRestricted: nextState.restricted,
          allowedTransitionSlugs: nextState.slugs,
        },
      });
    } catch (error) {
      toast.error(
        errorMessage(error, t("settings:columnEditor.toastUpdateError")),
      );
      setStates((previous) =>
        new Map(previous).set(source.id, toState(source)),
      );
    } finally {
      setSavingIds((previous) => {
        const next = new Set(previous);
        next.delete(source.id);
        return next;
      });
    }
  };

  if (columns.length < 2) {
    return (
      <SettingsCard className="px-4 py-3 text-muted-foreground text-sm">
        {t("settings:projectWorkflow.transitionsEmpty")}
      </SettingsCard>
    );
  }

  return (
    <SettingsCard>
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0 text-[13px]">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 min-w-36 border-border/70 border-b bg-card px-4 py-2.5 text-left font-medium text-muted-foreground text-xs">
                {t("settings:projectWorkflow.transitionsFrom")}
              </th>
              {columns.map((column) => (
                <th
                  key={column.id}
                  className="min-w-24 border-border/70 border-b bg-card px-2 py-2.5 text-center font-medium text-muted-foreground text-xs"
                >
                  <span className="inline-flex items-center gap-1.5">
                    {getColumnIcon(column.slug, column.isFinal, column.icon)}
                    <span className="max-w-24 truncate">{column.name}</span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {columns.map((source) => {
              const state = stateKey(states, source);
              const isSaving = savingIds.has(source.id);
              return (
                <tr key={source.id}>
                  <th className="sticky left-0 z-10 border-border/50 border-b bg-card px-4 py-1.5 text-left font-medium">
                    <span className="flex items-center gap-1.5">
                      {getColumnIcon(source.slug, source.isFinal, source.icon)}
                      <span className="max-w-32 truncate">{source.name}</span>
                      {state.restricted ? null : (
                        <span className="rounded bg-muted px-1.5 py-0.5 font-normal text-[11px] text-muted-foreground">
                          {t("settings:projectWorkflow.transitionsAny")}
                        </span>
                      )}
                    </span>
                  </th>
                  {columns.map((target) => {
                    const isSelf = source.id === target.id;
                    const allowed = isSelf
                      ? false
                      : state.restricted
                        ? state.slugs.includes(target.slug)
                        : true;
                    return (
                      <td
                        key={target.id}
                        className="border-border/50 border-b px-2 py-1.5 text-center"
                      >
                        {isSelf ? (
                          <span
                            title={t(
                              "settings:projectWorkflow.transitionsSelf",
                            )}
                            className="mx-auto flex size-7 items-center justify-center text-muted-foreground/30"
                          >
                            <Ban aria-hidden="true" className="size-3.5" />
                          </span>
                        ) : (
                          <button
                            type="button"
                            aria-pressed={allowed}
                            aria-label={t(
                              "settings:projectWorkflow.transitionCellAria",
                              { from: source.name, to: target.name },
                            )}
                            disabled={!canEdit || isSaving}
                            onClick={() => void toggle(source, target)}
                            className={cn(
                              "mx-auto flex size-7 items-center justify-center rounded-md transition-colors",
                              allowed
                                ? "text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400"
                                : "text-muted-foreground/30 hover:bg-accent hover:text-muted-foreground",
                              (!canEdit || isSaving) &&
                                "cursor-default opacity-60 hover:bg-transparent",
                            )}
                          >
                            {allowed ? (
                              <Check aria-hidden="true" className="size-4" />
                            ) : (
                              <Ban aria-hidden="true" className="size-3.5" />
                            )}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="px-4 py-2.5 text-muted-foreground text-xs">
        {t("settings:projectWorkflow.transitionsHint")}
      </p>
    </SettingsCard>
  );
}
