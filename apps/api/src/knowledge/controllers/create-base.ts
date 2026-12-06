import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";
import type { KnowledgeVisibility } from "../access";

export default async function createKnowledgeBase(
  input: {
    workspaceId: string;
    name: string;
    description?: string;
    visibility?: "workspace" | "members" | "private";
  },
  userId: string,
) {
  return db.transaction(async (tx) => {
    const [base] = await tx
      .insert(schema.knowledgeBaseTable)
      .values({
        workspaceId: input.workspaceId,
        name: input.name,
        description: input.description ?? "",
        visibility: input.visibility ?? "workspace",
        createdBy: userId,
        updatedBy: userId,
      })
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
      throw new HTTPException(500, {
        message: "Knowledge base could not be created",
      });
    }

    await tx.insert(schema.knowledgeBaseMemberTable).values({
      baseId: base.id,
      userId,
      role: "admin",
      createdBy: userId,
    });

    return {
      ...base,
      visibility: base.visibility as KnowledgeVisibility,
    };
  });
}
