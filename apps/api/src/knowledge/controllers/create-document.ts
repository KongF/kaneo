import { and, eq, isNull, sql } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";

async function assertFolderInBase(
  baseId: string,
  folderId: string | null | undefined,
) {
  if (!folderId) return;
  const [folder] = await db
    .select({ baseId: schema.knowledgeFolderTable.baseId })
    .from(schema.knowledgeFolderTable)
    .where(eq(schema.knowledgeFolderTable.id, folderId))
    .limit(1);

  if (!folder || folder.baseId !== baseId) {
    throw new HTTPException(400, { message: "Folder not found" });
  }
}

export default async function createKnowledgeDocument(
  input: {
    baseId: string;
    title?: string;
    folderId?: string | null;
    content?: string;
    tags?: string[];
  },
  userId: string,
) {
  await assertFolderInBase(input.baseId, input.folderId);

  const [last] = await db
    .select({
      position: sql<number>`coalesce(max(${schema.knowledgeDocumentTable.position}), -1)::int`,
    })
    .from(schema.knowledgeDocumentTable)
    .where(
      and(
        eq(schema.knowledgeDocumentTable.baseId, input.baseId),
        input.folderId
          ? eq(schema.knowledgeDocumentTable.folderId, input.folderId)
          : isNull(schema.knowledgeDocumentTable.folderId),
      ),
    );

  const [document] = await db
    .insert(schema.knowledgeDocumentTable)
    .values({
      baseId: input.baseId,
      folderId: input.folderId ?? null,
      title: input.title ?? "Untitled document",
      content: input.content ?? "",
      tags: input.tags ?? [],
      position: (last?.position ?? -1) + 1,
      createdBy: userId,
      updatedBy: userId,
    })
    .returning();

  return document;
}
