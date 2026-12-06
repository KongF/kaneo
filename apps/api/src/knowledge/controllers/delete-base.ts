import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";

export default async function deleteKnowledgeBase(baseId: string) {
  const [deleted] = await db
    .delete(schema.knowledgeBaseTable)
    .where(eq(schema.knowledgeBaseTable.id, baseId))
    .returning({ id: schema.knowledgeBaseTable.id });

  if (!deleted) {
    throw new HTTPException(404, { message: "Knowledge base not found" });
  }

  return deleted;
}
