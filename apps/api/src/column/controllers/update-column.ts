import { and, eq, inArray } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import { columnTable, columnTransitionTable } from "../../database/schema";
import { publishEvent } from "../../events";
import { getProjectSubtaskParentProjects } from "../../task/get-subtask-parent-projects";
import { loadAllowedTransitionSlugs } from "../allowed-transitions";

async function updateColumn(
  id: string,
  data: {
    name?: string;
    icon?: string | null;
    color?: string | null;
    isFinal?: boolean;
    transitionsRestricted?: boolean;
    allowedTransitionSlugs?: string[];
  },
) {
  const existing = await db.query.columnTable.findFirst({
    where: eq(columnTable.id, id),
  });

  if (!existing) {
    throw new HTTPException(404, { message: "Column not found" });
  }

  const allowedSlugs =
    data.allowedTransitionSlugs === undefined
      ? undefined
      : [...new Set(data.allowedTransitionSlugs)];

  const restrict =
    data.transitionsRestricted ??
    (allowedSlugs !== undefined ? allowedSlugs.length > 0 : undefined);

  const updated = await db.transaction(async (tx) => {
    if (restrict === false) {
      await tx
        .delete(columnTransitionTable)
        .where(eq(columnTransitionTable.fromColumnId, id));
    } else if (restrict === true && allowedSlugs !== undefined) {
      if (allowedSlugs.includes(existing.slug)) {
        throw new HTTPException(400, {
          message: "A column cannot transition to itself",
        });
      }

      const targets = allowedSlugs.length
        ? await tx
            .select({ id: columnTable.id })
            .from(columnTable)
            .where(
              and(
                eq(columnTable.projectId, existing.projectId),
                inArray(columnTable.slug, allowedSlugs),
              ),
            )
        : [];

      if (targets.length !== allowedSlugs.length) {
        throw new HTTPException(400, {
          message: "Every transition target must be a column in this project",
        });
      }

      await tx
        .delete(columnTransitionTable)
        .where(eq(columnTransitionTable.fromColumnId, id));
      if (targets.length) {
        await tx.insert(columnTransitionTable).values(
          targets.map((target) => ({
            projectId: existing.projectId,
            fromColumnId: id,
            toColumnId: target.id,
          })),
        );
      }
    }

    const [row] = await tx
      .update(columnTable)
      .set({
        ...(data.name !== undefined && { name: data.name }),
        ...(data.icon !== undefined && { icon: data.icon }),
        ...(data.color !== undefined && { color: data.color }),
        ...(data.isFinal !== undefined && { isFinal: data.isFinal }),
        ...(restrict !== undefined && { transitionsRestricted: restrict }),
      })
      .where(eq(columnTable.id, id))
      .returning();

    if (!row) {
      throw new HTTPException(500, { message: "Failed to update column" });
    }

    return row;
  });

  if (existing.isFinal !== updated.isFinal) {
    await publishEvent("column.finality_changed", {
      projectId: updated.projectId,
      status: updated.slug,
      isFinal: updated.isFinal,
    });
    const parents = await getProjectSubtaskParentProjects(
      updated.projectId,
      updated.slug,
    );
    await publishEvent("subtask-parents.refresh", {
      projects: [
        { projectId: updated.projectId },
        ...parents.filter((p) => p.projectId !== updated.projectId),
      ],
    });
  }

  await publishEvent("project.updated", { projectId: updated.projectId });

  const allowedTransitionSlugs =
    (await loadAllowedTransitionSlugs(updated.projectId)).get(updated.id) ?? [];

  return { ...updated, allowedTransitionSlugs };
}

export default updateColumn;
