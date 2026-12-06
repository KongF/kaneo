import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";
import type { KnowledgeRole } from "../access";

export default async function addKnowledgeMember(
  baseId: string,
  input: { userId: string; role: KnowledgeRole },
  actorId: string,
) {
  const [base] = await db
    .select({
      workspaceId: schema.knowledgeBaseTable.workspaceId,
      createdBy: schema.knowledgeBaseTable.createdBy,
    })
    .from(schema.knowledgeBaseTable)
    .where(eq(schema.knowledgeBaseTable.id, baseId))
    .limit(1);

  if (!base) {
    throw new HTTPException(404, { message: "Knowledge base not found" });
  }

  if (base.createdBy === input.userId && input.role !== "admin") {
    throw new HTTPException(400, {
      message: "The knowledge base creator must stay an admin",
    });
  }

  const [workspaceMember, user] = await Promise.all([
    db
      .select({ id: schema.workspaceUserTable.id })
      .from(schema.workspaceUserTable)
      .where(
        and(
          eq(schema.workspaceUserTable.workspaceId, base.workspaceId),
          eq(schema.workspaceUserTable.userId, input.userId),
        ),
      )
      .limit(1),
    db
      .select({
        name: schema.userTable.name,
        email: schema.userTable.email,
        image: schema.userTable.image,
      })
      .from(schema.userTable)
      .where(eq(schema.userTable.id, input.userId))
      .limit(1),
  ]);

  if (!workspaceMember[0] || !user[0]) {
    throw new HTTPException(400, {
      message: "User is not a member of this workspace",
    });
  }

  const [member] = await db
    .insert(schema.knowledgeBaseMemberTable)
    .values({
      baseId,
      userId: input.userId,
      role: input.role,
      createdBy: actorId,
    })
    .onConflictDoUpdate({
      target: [
        schema.knowledgeBaseMemberTable.baseId,
        schema.knowledgeBaseMemberTable.userId,
      ],
      set: { role: input.role, updatedAt: new Date() },
    })
    .returning({
      userId: schema.knowledgeBaseMemberTable.userId,
      role: schema.knowledgeBaseMemberTable.role,
      createdAt: schema.knowledgeBaseMemberTable.createdAt,
    });

  return {
    userId: input.userId,
    name: user[0].name,
    email: user[0].email,
    image: user[0].image,
    role: (member?.role ?? input.role) as KnowledgeRole,
    createdAt: member?.createdAt ?? new Date(),
  };
}
