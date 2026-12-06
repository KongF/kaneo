import { desc, eq } from "drizzle-orm";
import db, { schema } from "../../database";

export default async function listKnowledgeDocumentVersions(
  documentId: string,
) {
  return db
    .select({
      id: schema.knowledgeDocumentVersionTable.id,
      title: schema.knowledgeDocumentVersionTable.title,
      content: schema.knowledgeDocumentVersionTable.content,
      createdBy: schema.knowledgeDocumentVersionTable.createdBy,
      createdByName: schema.userTable.name,
      createdAt: schema.knowledgeDocumentVersionTable.createdAt,
    })
    .from(schema.knowledgeDocumentVersionTable)
    .leftJoin(
      schema.userTable,
      eq(schema.knowledgeDocumentVersionTable.createdBy, schema.userTable.id),
    )
    .where(eq(schema.knowledgeDocumentVersionTable.documentId, documentId))
    .orderBy(desc(schema.knowledgeDocumentVersionTable.createdAt));
}
