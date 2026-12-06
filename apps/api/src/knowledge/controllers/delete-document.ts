import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";
import { deleteStorageObject } from "../../storage";

export default async function deleteKnowledgeDocument(documentId: string) {
  const assets = await db
    .select({ objectKey: schema.knowledgeAssetTable.objectKey })
    .from(schema.knowledgeAssetTable)
    .where(eq(schema.knowledgeAssetTable.documentId, documentId));

  const [deleted] = await db
    .delete(schema.knowledgeDocumentTable)
    .where(eq(schema.knowledgeDocumentTable.id, documentId))
    .returning({ id: schema.knowledgeDocumentTable.id });

  if (!deleted) {
    throw new HTTPException(404, { message: "Knowledge document not found" });
  }

  for (const asset of assets) {
    deleteStorageObject(asset.objectKey).catch((error) => {
      console.error("Failed to delete knowledge attachment object:", error);
    });
  }

  return deleted;
}
