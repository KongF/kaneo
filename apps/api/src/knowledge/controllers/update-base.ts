import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";
import type { KnowledgeVisibility } from "../access";

export default async function updateKnowledgeBase(
  baseId: string,
  input: {
    name?: string;
    description?: string;
    visibility?: "workspace" | "members" | "private";
  },
  userId: string,
) {
  const [base] = await db
    .update(schema.knowledgeBaseTable)
    .set({
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(input.visibility !== undefined
        ? { visibility: input.visibility }
        : {}),
      updatedBy: userId,
    })
    .where(eq(schema.knowledgeBaseTable.id, baseId))
    .returning({
      id: schema.knowledgeBaseTable.id,
      workspaceId: schema.knowledgeBaseTable.workspaceId,
      name: schema.knowledgeBaseTable.name,
      description: schema.knowledgeBaseTable.description,
      visibility: schema.knowledgeBaseTable.visibility,
      createdBy: schema.knowledgeBaseTable.createdBy,
      createdAt: schema.knowledgeBaseTable.createdAt,
      updatedAt: schema.knowledgeBaseTable.updatedAt,
    });

  if (!base) {
    throw new HTTPException(404, { message: "Knowledge base not found" });
  }

  return {
    ...base,
    visibility: base.visibility as KnowledgeVisibility,
  };
}
