import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";
import {
  pruneKnowledgeDocumentVersions,
  snapshotKnowledgeDocument,
} from "../versioning";
import getKnowledgeDocument from "./get-document";

export default async function restoreKnowledgeDocumentVersion(
  documentId: string,
  versionId: string,
  userId: string,
) {
  const [version] = await db
    .select({
      id: schema.knowledgeDocumentVersionTable.id,
      title: schema.knowledgeDocumentVersionTable.title,
      content: schema.knowledgeDocumentVersionTable.content,
    })
    .from(schema.knowledgeDocumentVersionTable)
    .where(
      and(
        eq(schema.knowledgeDocumentVersionTable.id, versionId),
        eq(schema.knowledgeDocumentVersionTable.documentId, documentId),
      ),
    )
    .limit(1);

  if (!version) {
    throw new HTTPException(404, { message: "Knowledge version not found" });
  }

  // Keep the state that is about to be replaced so restoring is reversible.
  await snapshotKnowledgeDocument(documentId, userId, { force: true });

  const [document] = await db
    .update(schema.knowledgeDocumentTable)
    .set({
      title: version.title,
      content: version.content,
      updatedBy: userId,
    })
    .where(eq(schema.knowledgeDocumentTable.id, documentId))
    .returning({ id: schema.knowledgeDocumentTable.id });

  if (!document) {
    throw new HTTPException(404, { message: "Knowledge document not found" });
  }

  await pruneKnowledgeDocumentVersions(documentId);

  return getKnowledgeDocument(documentId);
}
