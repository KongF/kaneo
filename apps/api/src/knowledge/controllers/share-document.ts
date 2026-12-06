import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";

export default async function setKnowledgeDocumentShare(
  documentId: string,
  input: { enabled?: boolean; regenerate?: boolean },
) {
  const [existing] = await db
    .select({ shareToken: schema.knowledgeDocumentTable.shareToken })
    .from(schema.knowledgeDocumentTable)
    .where(eq(schema.knowledgeDocumentTable.id, documentId))
    .limit(1);

  if (!existing) {
    throw new HTTPException(404, { message: "Knowledge document not found" });
  }

  let shareToken: string | null;
  if (input.regenerate) {
    // A new token invalidates every previously shared link.
    shareToken = randomUUID();
  } else if (input.enabled === false) {
    shareToken = null;
  } else {
    shareToken = existing.shareToken ?? randomUUID();
  }

  const [document] = await db
    .update(schema.knowledgeDocumentTable)
    .set({ shareToken })
    .where(eq(schema.knowledgeDocumentTable.id, documentId))
    .returning({ shareToken: schema.knowledgeDocumentTable.shareToken });

  if (!document) {
    throw new HTTPException(404, { message: "Knowledge document not found" });
  }

  return document;
}
