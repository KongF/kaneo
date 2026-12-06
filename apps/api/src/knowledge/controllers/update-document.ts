import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";
import {
  pruneKnowledgeDocumentVersions,
  snapshotKnowledgeDocument,
} from "../versioning";

async function assertFolderInBase(baseId: string, folderId: string | null) {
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

export default async function updateKnowledgeDocument(
  documentId: string,
  input: {
    title?: string;
    content?: string;
    tags?: string[];
    folderId?: string | null;
  },
  userId: string,
) {
  const [existing] = await db
    .select({
      baseId: schema.knowledgeDocumentTable.baseId,
      title: schema.knowledgeDocumentTable.title,
      content: schema.knowledgeDocumentTable.content,
    })
    .from(schema.knowledgeDocumentTable)
    .where(eq(schema.knowledgeDocumentTable.id, documentId))
    .limit(1);

  if (!existing) {
    throw new HTTPException(404, { message: "Knowledge document not found" });
  }

  if (input.folderId !== undefined) {
    await assertFolderInBase(existing.baseId, input.folderId);
  }

  const titleChanged =
    input.title !== undefined && input.title !== existing.title;
  const contentChanged =
    input.content !== undefined && input.content !== existing.content;

  if (titleChanged || contentChanged) {
    const snapshot = await snapshotKnowledgeDocument(documentId, userId);
    if (snapshot) await pruneKnowledgeDocumentVersions(documentId);
  }

  const [document] = await db
    .update(schema.knowledgeDocumentTable)
    .set({
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.content !== undefined ? { content: input.content } : {}),
      ...(input.tags !== undefined ? { tags: input.tags } : {}),
      ...(input.folderId !== undefined ? { folderId: input.folderId } : {}),
      updatedBy: userId,
    })
    .where(eq(schema.knowledgeDocumentTable.id, documentId))
    .returning();

  if (!document) {
    throw new HTTPException(404, { message: "Knowledge document not found" });
  }

  return document;
}
