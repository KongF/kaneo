import { and, eq, isNull, sql } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";

export default async function createKnowledgeFolder(
  input: { baseId: string; name: string; parentId?: string | null },
  userId: string,
) {
  if (input.parentId) {
    const [parent] = await db
      .select({
        id: schema.knowledgeFolderTable.id,
        baseId: schema.knowledgeFolderTable.baseId,
      })
      .from(schema.knowledgeFolderTable)
      .where(eq(schema.knowledgeFolderTable.id, input.parentId))
      .limit(1);

    if (!parent || parent.baseId !== input.baseId) {
      throw new HTTPException(400, { message: "Parent folder not found" });
    }
  }

  const [last] = await db
    .select({
      position: sql<number>`coalesce(max(${schema.knowledgeFolderTable.position}), -1)::int`,
    })
    .from(schema.knowledgeFolderTable)
    .where(
      and(
        eq(schema.knowledgeFolderTable.baseId, input.baseId),
        input.parentId
          ? eq(schema.knowledgeFolderTable.parentId, input.parentId)
          : isNull(schema.knowledgeFolderTable.parentId),
      ),
    );

  const [folder] = await db
    .insert(schema.knowledgeFolderTable)
    .values({
      baseId: input.baseId,
      parentId: input.parentId ?? null,
      name: input.name,
      position: (last?.position ?? -1) + 1,
      createdBy: userId,
      updatedBy: userId,
    })
    .returning({
      id: schema.knowledgeFolderTable.id,
      baseId: schema.knowledgeFolderTable.baseId,
      parentId: schema.knowledgeFolderTable.parentId,
      name: schema.knowledgeFolderTable.name,
      position: schema.knowledgeFolderTable.position,
    });

  return folder;
}
