import { and, asc, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";
import type { KnowledgeRole, KnowledgeVisibility } from "../access";

export default async function getKnowledgeBase(
  baseId: string,
  role: KnowledgeRole,
  userId: string,
) {
  const [base] = await db
    .select({
      id: schema.knowledgeBaseTable.id,
      name: schema.knowledgeBaseTable.name,
      description: schema.knowledgeBaseTable.description,
      visibility: schema.knowledgeBaseTable.visibility,
      createdBy: schema.knowledgeBaseTable.createdBy,
      createdAt: schema.knowledgeBaseTable.createdAt,
      updatedAt: schema.knowledgeBaseTable.updatedAt,
    })
    .from(schema.knowledgeBaseTable)
    .where(eq(schema.knowledgeBaseTable.id, baseId))
    .limit(1);

  if (!base) {
    throw new HTTPException(404, { message: "Knowledge base not found" });
  }

  const folders = await db
    .select({
      id: schema.knowledgeFolderTable.id,
      baseId: schema.knowledgeFolderTable.baseId,
      parentId: schema.knowledgeFolderTable.parentId,
      name: schema.knowledgeFolderTable.name,
      position: schema.knowledgeFolderTable.position,
    })
    .from(schema.knowledgeFolderTable)
    .where(eq(schema.knowledgeFolderTable.baseId, baseId))
    .orderBy(
      asc(schema.knowledgeFolderTable.position),
      asc(schema.knowledgeFolderTable.name),
    );

  const documents = await db
    .select({
      id: schema.knowledgeDocumentTable.id,
      baseId: schema.knowledgeDocumentTable.baseId,
      folderId: schema.knowledgeDocumentTable.folderId,
      title: schema.knowledgeDocumentTable.title,
      tags: schema.knowledgeDocumentTable.tags,
      position: schema.knowledgeDocumentTable.position,
      updatedAt: schema.knowledgeDocumentTable.updatedAt,
      shareToken: schema.knowledgeDocumentTable.shareToken,
    })
    .from(schema.knowledgeDocumentTable)
    .where(eq(schema.knowledgeDocumentTable.baseId, baseId))
    .orderBy(
      asc(schema.knowledgeDocumentTable.position),
      asc(schema.knowledgeDocumentTable.title),
    );

  const [favorite] = await db
    .select({ id: schema.knowledgeBaseFavoriteTable.id })
    .from(schema.knowledgeBaseFavoriteTable)
    .where(
      and(
        eq(schema.knowledgeBaseFavoriteTable.baseId, baseId),
        eq(schema.knowledgeBaseFavoriteTable.userId, userId),
      ),
    )
    .limit(1);

  return {
    base: {
      ...base,
      visibility: base.visibility as KnowledgeVisibility,
      favorite: Boolean(favorite),
    },
    role,
    folders,
    documents,
  };
}
