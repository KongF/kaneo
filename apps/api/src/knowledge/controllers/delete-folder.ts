import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";

export default async function deleteKnowledgeFolder(folderId: string) {
  const [deleted] = await db
    .delete(schema.knowledgeFolderTable)
    .where(eq(schema.knowledgeFolderTable.id, folderId))
    .returning({ id: schema.knowledgeFolderTable.id });

  if (!deleted) {
    throw new HTTPException(404, { message: "Knowledge folder not found" });
  }

  return deleted;
}
