import db, { schema } from "../../database";

export default async function recordKnowledgeDocumentView(
  documentId: string,
  userId: string,
) {
  await db
    .insert(schema.knowledgeDocumentViewTable)
    .values({ documentId, userId, viewedAt: new Date() })
    .onConflictDoUpdate({
      target: [
        schema.knowledgeDocumentViewTable.userId,
        schema.knowledgeDocumentViewTable.documentId,
      ],
      set: { viewedAt: new Date() },
    });
}
