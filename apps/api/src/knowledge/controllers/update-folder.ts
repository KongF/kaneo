import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";

async function assertParentIsValid(
  folderId: string,
  baseId: string,
  parentId: string,
) {
  if (parentId === folderId) {
    throw new HTTPException(400, {
      message: "A folder cannot be its own parent",
    });
  }

  const seen = new Set<string>();
  let cursor: string | null = parentId;
  while (cursor) {
    if (cursor === folderId) {
      throw new HTTPException(400, {
        message: "Moving the folder would create a cycle",
      });
    }
    if (seen.has(cursor)) return;
    seen.add(cursor);

    const [row] = await db
      .select({
        parentId: schema.knowledgeFolderTable.parentId,
        baseId: schema.knowledgeFolderTable.baseId,
      })
      .from(schema.knowledgeFolderTable)
      .where(eq(schema.knowledgeFolderTable.id, cursor))
      .limit(1);

    if (!row || row.baseId !== baseId) {
      throw new HTTPException(400, { message: "Parent folder not found" });
    }
    cursor = row.parentId;
  }
}

export default async function updateKnowledgeFolder(
  folderId: string,
  input: { name?: string; parentId?: string | null },
  userId: string,
) {
  const [existing] = await db
    .select({
      id: schema.knowledgeFolderTable.id,
      baseId: schema.knowledgeFolderTable.baseId,
    })
    .from(schema.knowledgeFolderTable)
    .where(eq(schema.knowledgeFolderTable.id, folderId))
    .limit(1);

  if (!existing) {
    throw new HTTPException(404, { message: "Knowledge folder not found" });
  }

  if (input.parentId) {
    await assertParentIsValid(folderId, existing.baseId, input.parentId);
  }

  const [folder] = await db
    .update(schema.knowledgeFolderTable)
    .set({
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.parentId !== undefined ? { parentId: input.parentId } : {}),
      updatedBy: userId,
    })
    .where(eq(schema.knowledgeFolderTable.id, folderId))
    .returning({
      id: schema.knowledgeFolderTable.id,
      baseId: schema.knowledgeFolderTable.baseId,
      parentId: schema.knowledgeFolderTable.parentId,
      name: schema.knowledgeFolderTable.name,
      position: schema.knowledgeFolderTable.position,
    });

  if (!folder) {
    throw new HTTPException(404, { message: "Knowledge folder not found" });
  }

  return folder;
}
