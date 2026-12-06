import { asc, eq } from "drizzle-orm";
import db, { schema } from "../../database";

export default async function listKnowledgeDocumentComments(
  documentId: string,
) {
  return db
    .select({
      id: schema.knowledgeDocumentCommentTable.id,
      documentId: schema.knowledgeDocumentCommentTable.documentId,
      content: schema.knowledgeDocumentCommentTable.content,
      authorId: schema.knowledgeDocumentCommentTable.authorId,
      authorName: schema.userTable.name,
      authorImage: schema.userTable.image,
      createdAt: schema.knowledgeDocumentCommentTable.createdAt,
    })
    .from(schema.knowledgeDocumentCommentTable)
    .leftJoin(
      schema.userTable,
      eq(schema.knowledgeDocumentCommentTable.authorId, schema.userTable.id),
    )
    .where(eq(schema.knowledgeDocumentCommentTable.documentId, documentId))
    .orderBy(asc(schema.knowledgeDocumentCommentTable.createdAt));
}
