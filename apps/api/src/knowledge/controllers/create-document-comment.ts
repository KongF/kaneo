import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";

export default async function createKnowledgeDocumentComment(
  documentId: string,
  workspaceId: string,
  content: string,
  userId: string,
) {
  const [document] = await db
    .select({ id: schema.knowledgeDocumentTable.id })
    .from(schema.knowledgeDocumentTable)
    .where(eq(schema.knowledgeDocumentTable.id, documentId))
    .limit(1);

  if (!document) {
    throw new HTTPException(404, { message: "Knowledge document not found" });
  }

  const [comment] = await db
    .insert(schema.knowledgeDocumentCommentTable)
    .values({ documentId, workspaceId, content, authorId: userId })
    .returning({ id: schema.knowledgeDocumentCommentTable.id });

  if (!comment) {
    throw new HTTPException(500, { message: "Unable to create comment" });
  }

  const [row] = await db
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
    .where(eq(schema.knowledgeDocumentCommentTable.id, comment.id))
    .limit(1);

  return row;
}
