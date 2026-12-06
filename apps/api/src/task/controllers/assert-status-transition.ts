import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type db from "../../database";
import { columnTable, columnTransitionTable } from "../../database/schema";
import { VIRTUAL_STATUSES } from "../validate-task-fields";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

function isVirtualStatus(status: string) {
  return (VIRTUAL_STATUSES as readonly string[]).includes(status);
}

// A restricted source column only allows the listed target columns; with no
// rows every move is blocked. Unrestricted columns and the planned/archived
// buckets accept any transition.
export async function assertStatusTransitionAllowed(
  tx: Transaction,
  projectId: string,
  fromStatus: string,
  toStatus: string,
) {
  if (fromStatus === toStatus) return;
  if (isVirtualStatus(fromStatus) || isVirtualStatus(toStatus)) return;

  const [fromColumn] = await tx
    .select({
      id: columnTable.id,
      name: columnTable.name,
      transitionsRestricted: columnTable.transitionsRestricted,
    })
    .from(columnTable)
    .where(
      and(
        eq(columnTable.projectId, projectId),
        eq(columnTable.slug, fromStatus),
      ),
    )
    .limit(1)
    .for("key share");
  if (!fromColumn || !fromColumn.transitionsRestricted) return;

  const targets = await tx
    .select({ slug: columnTable.slug, name: columnTable.name })
    .from(columnTransitionTable)
    .innerJoin(
      columnTable,
      eq(columnTransitionTable.toColumnId, columnTable.id),
    )
    .where(eq(columnTransitionTable.fromColumnId, fromColumn.id));
  if (targets.some((target) => target.slug === toStatus)) return;

  const [toColumn] = await tx
    .select({ name: columnTable.name })
    .from(columnTable)
    .where(
      and(eq(columnTable.projectId, projectId), eq(columnTable.slug, toStatus)),
    )
    .limit(1);

  throw new HTTPException(400, {
    message: targets.length
      ? `A task cannot move from "${fromColumn.name}" to "${toColumn?.name ?? toStatus}". Allowed columns: ${targets.map((target) => target.name).join(", ")}`
      : `A task cannot move from "${fromColumn.name}"; no outgoing transitions are allowed.`,
  });
}
