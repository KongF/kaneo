import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";

export default async function deleteKnowledgeDocumentComment(
  documentId: string,
  commentId: string,
  userId: string,
  canModerate: boolean,
) {
  const [comment] = await db
    .select({ authorId: schema.knowledgeDocumentCommentTable.authorId })
    .from(schema.knowledgeDocumentCommentTable)
    .where(
      and(
        eq(schema.knowledgeDocumentCommentTable.id, commentId),
        eq(schema.knowledgeDocumentCommentTable.documentId, documentId),
      ),
    )
    .limit(1);

  if (!comment) {
    throw new HTTPException(404, { message: "Knowledge comment not found" });
  }

  if (comment.authorId !== userId && !canModerate) {
    throw new HTTPException(403, {
      message:
        "Only the author or a knowledge base admin can delete this comment",
    });
  }

  await db
    .delete(schema.knowledgeDocumentCommentTable)
    .where(eq(schema.knowledgeDocumentCommentTable.id, commentId));

  return { id: commentId };
}
