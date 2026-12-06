import { and, asc, eq, inArray, or } from "drizzle-orm";
import db, { schema } from "../../database";
import type { KnowledgeVisibility } from "../access";

type ListKnowledgeBasesOptions = {
  userId: string;
  all: boolean;
  workspaceVisible: boolean;
};

export default async function listKnowledgeBases(
  workspaceId: string,
  options: ListKnowledgeBasesOptions,
) {
  const conditions = [eq(schema.knowledgeBaseTable.workspaceId, workspaceId)];

  if (!options.all) {
    const access = [eq(schema.knowledgeBaseTable.createdBy, options.userId)];

    if (options.workspaceVisible) {
      access.push(eq(schema.knowledgeBaseTable.visibility, "workspace"));
    }

    access.push(
      inArray(
        schema.knowledgeBaseTable.id,
        db
          .select({ baseId: schema.knowledgeBaseMemberTable.baseId })
          .from(schema.knowledgeBaseMemberTable)
          .where(eq(schema.knowledgeBaseMemberTable.userId, options.userId)),
      ),
    );

    const accessCondition = or(...access);
    if (accessCondition) conditions.push(accessCondition);
  }

  const rows = await db
    .select({
      id: schema.knowledgeBaseTable.id,
      workspaceId: schema.knowledgeBaseTable.workspaceId,
      name: schema.knowledgeBaseTable.name,
      description: schema.knowledgeBaseTable.description,
      visibility: schema.knowledgeBaseTable.visibility,
      createdBy: schema.knowledgeBaseTable.createdBy,
      documentCount: db.$count(
        schema.knowledgeDocumentTable,
        eq(schema.knowledgeDocumentTable.baseId, schema.knowledgeBaseTable.id),
      ),
      createdAt: schema.knowledgeBaseTable.createdAt,
      updatedAt: schema.knowledgeBaseTable.updatedAt,
    })
    .from(schema.knowledgeBaseTable)
    .where(and(...conditions))
    .orderBy(asc(schema.knowledgeBaseTable.name));

  const favorites = rows.length
    ? await db
        .select({ baseId: schema.knowledgeBaseFavoriteTable.baseId })
        .from(schema.knowledgeBaseFavoriteTable)
        .where(
          and(
            eq(schema.knowledgeBaseFavoriteTable.userId, options.userId),
            inArray(
              schema.knowledgeBaseFavoriteTable.baseId,
              rows.map((row) => row.id),
            ),
          ),
        )
    : [];
  const favoriteIds = new Set(favorites.map((row) => row.baseId));

  return rows.map((row) => ({
    ...row,
    visibility: row.visibility as KnowledgeVisibility,
    favorite: favoriteIds.has(row.id),
  }));
}
