import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";

type ReorderInput = {
  folders?: { id: string; parentId: string | null; position: number }[];
  documents?: { id: string; folderId: string | null; position: number }[];
};

function assertNoFolderCycle(
  folderId: string,
  proposedParents: Map<string, string | null>,
) {
  const seen = new Set<string>();
  let cursor = proposedParents.get(folderId) ?? null;

  while (cursor) {
    if (cursor === folderId) {
      throw new HTTPException(400, {
        message: "Moving the folder would create a cycle",
      });
    }
    if (seen.has(cursor)) return;
    seen.add(cursor);
    cursor = proposedParents.get(cursor) ?? null;
  }
}

export default async function reorderKnowledge(
  baseId: string,
  input: ReorderInput,
  userId: string,
) {
  const [folderRows, documentRows] = await Promise.all([
    db
      .select({
        id: schema.knowledgeFolderTable.id,
        parentId: schema.knowledgeFolderTable.parentId,
      })
      .from(schema.knowledgeFolderTable)
      .where(eq(schema.knowledgeFolderTable.baseId, baseId)),
    db
      .select({ id: schema.knowledgeDocumentTable.id })
      .from(schema.knowledgeDocumentTable)
      .where(eq(schema.knowledgeDocumentTable.baseId, baseId)),
  ]);

  const folderIds = new Set(folderRows.map((folder) => folder.id));
  const documentIds = new Set(documentRows.map((document) => document.id));
  const proposedParents = new Map(
    folderRows.map((folder) => [folder.id, folder.parentId]),
  );

  for (const folder of input.folders ?? []) {
    if (!folderIds.has(folder.id)) {
      throw new HTTPException(400, {
        message: "Folder does not belong to this knowledge base",
      });
    }
    if (folder.parentId && !folderIds.has(folder.parentId)) {
      throw new HTTPException(400, {
        message: "Parent folder does not belong to this knowledge base",
      });
    }
    proposedParents.set(folder.id, folder.parentId);
  }

  for (const folder of input.folders ?? []) {
    assertNoFolderCycle(folder.id, proposedParents);
  }

  for (const document of input.documents ?? []) {
    if (!documentIds.has(document.id)) {
      throw new HTTPException(400, {
        message: "Document does not belong to this knowledge base",
      });
    }
    if (document.folderId && !folderIds.has(document.folderId)) {
      throw new HTTPException(400, {
        message: "Folder does not belong to this knowledge base",
      });
    }
  }

  const folderUpdates = input.folders ?? [];
  const documentUpdates = input.documents ?? [];

  await db.transaction(async (tx) => {
    for (const folder of folderUpdates) {
      await tx
        .update(schema.knowledgeFolderTable)
        .set({
          parentId: folder.parentId,
          position: folder.position,
          updatedBy: userId,
        })
        .where(
          and(
            eq(schema.knowledgeFolderTable.id, folder.id),
            eq(schema.knowledgeFolderTable.baseId, baseId),
          ),
        );
    }

    for (const document of documentUpdates) {
      await tx
        .update(schema.knowledgeDocumentTable)
        .set({
          folderId: document.folderId,
          position: document.position,
          updatedBy: userId,
        })
        .where(
          and(
            eq(schema.knowledgeDocumentTable.id, document.id),
            eq(schema.knowledgeDocumentTable.baseId, baseId),
          ),
        );
    }
  });

  return { updated: folderUpdates.length + documentUpdates.length };
}
