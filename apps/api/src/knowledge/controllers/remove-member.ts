import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";

export default async function removeKnowledgeMember(
  baseId: string,
  userId: string,
) {
  const [base] = await db
    .select({ createdBy: schema.knowledgeBaseTable.createdBy })
    .from(schema.knowledgeBaseTable)
    .where(eq(schema.knowledgeBaseTable.id, baseId))
    .limit(1);

  if (!base) {
    throw new HTTPException(404, { message: "Knowledge base not found" });
  }

  if (base.createdBy === userId) {
    throw new HTTPException(400, {
      message: "The knowledge base creator cannot be removed",
    });
  }

  const [deleted] = await db
    .delete(schema.knowledgeBaseMemberTable)
    .where(
      and(
        eq(schema.knowledgeBaseMemberTable.baseId, baseId),
        eq(schema.knowledgeBaseMemberTable.userId, userId),
      ),
    )
    .returning({ userId: schema.knowledgeBaseMemberTable.userId });

  if (!deleted) {
    throw new HTTPException(404, { message: "Knowledge member not found" });
  }

  return deleted;
}
