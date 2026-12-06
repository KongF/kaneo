import { and, desc, eq, lt, notInArray } from "drizzle-orm";
import db, { schema } from "../database";

const MAX_VERSIONS = 50;
const RETENTION_MS = 90 * 24 * 60 * 60 * 1000;
// Autosave can fire every couple of seconds. Keep one version per editing
// burst instead of filling the history with nearly identical snapshots.
const MIN_INTERVAL_MS = 5 * 60 * 1000;

export async function snapshotKnowledgeDocument(
  documentId: string,
  userId: string,
  options: { force?: boolean } = {},
) {
  const [document] = await db
    .select({
      title: schema.knowledgeDocumentTable.title,
      content: schema.knowledgeDocumentTable.content,
    })
    .from(schema.knowledgeDocumentTable)
    .where(eq(schema.knowledgeDocumentTable.id, documentId))
    .limit(1);

  if (!document) return false;

  if (!options.force) {
    const [latest] = await db
      .select({ createdAt: schema.knowledgeDocumentVersionTable.createdAt })
      .from(schema.knowledgeDocumentVersionTable)
      .where(eq(schema.knowledgeDocumentVersionTable.documentId, documentId))
      .orderBy(desc(schema.knowledgeDocumentVersionTable.createdAt))
      .limit(1);

    if (latest && Date.now() - latest.createdAt.getTime() < MIN_INTERVAL_MS) {
      return false;
    }
  }

  await db.insert(schema.knowledgeDocumentVersionTable).values({
    documentId,
    title: document.title,
    content: document.content,
    createdBy: userId,
  });

  return true;
}

export async function pruneKnowledgeDocumentVersions(documentId: string) {
  await db
    .delete(schema.knowledgeDocumentVersionTable)
    .where(
      and(
        eq(schema.knowledgeDocumentVersionTable.documentId, documentId),
        lt(
          schema.knowledgeDocumentVersionTable.createdAt,
          new Date(Date.now() - RETENTION_MS),
        ),
      ),
    );

  const keep = db
    .select({ id: schema.knowledgeDocumentVersionTable.id })
    .from(schema.knowledgeDocumentVersionTable)
    .where(eq(schema.knowledgeDocumentVersionTable.documentId, documentId))
    .orderBy(desc(schema.knowledgeDocumentVersionTable.createdAt))
    .limit(MAX_VERSIONS);

  await db
    .delete(schema.knowledgeDocumentVersionTable)
    .where(
      and(
        eq(schema.knowledgeDocumentVersionTable.documentId, documentId),
        notInArray(schema.knowledgeDocumentVersionTable.id, keep),
      ),
    );
}
