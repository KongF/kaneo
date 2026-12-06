import { eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";

const creator = alias(schema.userTable, "knowledge_creator");
const updater = alias(schema.userTable, "knowledge_updater");

export default async function getKnowledgeDocument(documentId: string) {
  const [document] = await db
    .select({
      id: schema.knowledgeDocumentTable.id,
      baseId: schema.knowledgeDocumentTable.baseId,
      folderId: schema.knowledgeDocumentTable.folderId,
      title: schema.knowledgeDocumentTable.title,
      content: schema.knowledgeDocumentTable.content,
      tags: schema.knowledgeDocumentTable.tags,
      position: schema.knowledgeDocumentTable.position,
      shareToken: schema.knowledgeDocumentTable.shareToken,
      createdBy: schema.knowledgeDocumentTable.createdBy,
      updatedBy: schema.knowledgeDocumentTable.updatedBy,
      createdByName: creator.name,
      updatedByName: updater.name,
      createdAt: schema.knowledgeDocumentTable.createdAt,
      updatedAt: schema.knowledgeDocumentTable.updatedAt,
    })
    .from(schema.knowledgeDocumentTable)
    .leftJoin(creator, eq(schema.knowledgeDocumentTable.createdBy, creator.id))
    .leftJoin(updater, eq(schema.knowledgeDocumentTable.updatedBy, updater.id))
    .where(eq(schema.knowledgeDocumentTable.id, documentId))
    .limit(1);

  if (!document) {
    throw new HTTPException(404, { message: "Knowledge document not found" });
  }

  return document;
}
