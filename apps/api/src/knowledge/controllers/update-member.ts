import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";
import type { KnowledgeRole } from "../access";

export default async function updateKnowledgeMember(
  baseId: string,
  userId: string,
  role: KnowledgeRole,
) {
  const [base] = await db
    .select({ createdBy: schema.knowledgeBaseTable.createdBy })
    .from(schema.knowledgeBaseTable)
    .where(eq(schema.knowledgeBaseTable.id, baseId))
    .limit(1);

  if (!base) {
    throw new HTTPException(404, { message: "Knowledge base not found" });
  }

  if (base.createdBy === userId && role !== "admin") {
    throw new HTTPException(400, {
      message: "The knowledge base creator must stay an admin",
    });
  }

  const [member] = await db
    .update(schema.knowledgeBaseMemberTable)
    .set({ role })
    .where(
      and(
        eq(schema.knowledgeBaseMemberTable.baseId, baseId),
        eq(schema.knowledgeBaseMemberTable.userId, userId),
      ),
    )
    .returning({
      userId: schema.knowledgeBaseMemberTable.userId,
      createdAt: schema.knowledgeBaseMemberTable.createdAt,
    });

  if (!member) {
    throw new HTTPException(404, { message: "Knowledge member not found" });
  }

  const [user] = await db
    .select({
      name: schema.userTable.name,
      email: schema.userTable.email,
      image: schema.userTable.image,
    })
    .from(schema.userTable)
    .where(eq(schema.userTable.id, userId))
    .limit(1);

  return {
    userId,
    name: user?.name ?? "",
    email: user?.email ?? "",
    image: user?.image ?? null,
    role,
    createdAt: member.createdAt,
  };
}
