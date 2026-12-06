import { asc, eq } from "drizzle-orm";
import db from "../../database";
import { columnTable } from "../../database/schema";
import { loadAllowedTransitionSlugs } from "../allowed-transitions";

async function getColumns(projectId: string) {
  const [columns, allowedTransitions] = await Promise.all([
    db
      .select()
      .from(columnTable)
      .where(eq(columnTable.projectId, projectId))
      .orderBy(asc(columnTable.position)),
    loadAllowedTransitionSlugs(projectId),
  ]);

  return columns.map((column) => ({
    ...column,
    allowedTransitionSlugs: allowedTransitions.get(column.id) ?? [],
  }));
}

export default getColumns;
