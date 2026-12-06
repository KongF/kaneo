import { asc, eq } from "drizzle-orm";
import db from "../database";
import { columnTable, columnTransitionTable } from "../database/schema";

// Keyed by the source column id. A missing entry means the column is
// unrestricted, which is different from an explicitly empty list.
export async function loadAllowedTransitionSlugs(
  projectId: string,
  database: Pick<typeof db, "select"> = db,
): Promise<Map<string, string[]>> {
  const rows = await database
    .select({
      fromColumnId: columnTransitionTable.fromColumnId,
      slug: columnTable.slug,
    })
    .from(columnTransitionTable)
    .innerJoin(
      columnTable,
      eq(columnTransitionTable.toColumnId, columnTable.id),
    )
    .where(eq(columnTransitionTable.projectId, projectId))
    .orderBy(asc(columnTable.position), asc(columnTable.id));

  const byColumn = new Map<string, string[]>();
  for (const row of rows) {
    const slugs = byColumn.get(row.fromColumnId);
    if (slugs) {
      slugs.push(row.slug);
    } else {
      byColumn.set(row.fromColumnId, [row.slug]);
    }
  }
  return byColumn;
}
