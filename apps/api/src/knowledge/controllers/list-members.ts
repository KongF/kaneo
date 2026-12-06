import { asc, eq } from "drizzle-orm";
import db, { schema } from "../../database";
import type { KnowledgeRole } from "../access";

export default async function listKnowledgeMembers(baseId: string) {
  const rows = await db
    .select({
      userId: schema.knowledgeBaseMemberTable.userId,
      name: schema.userTable.name,
      email: schema.userTable.email,
      image: schema.userTable.image,
      role: schema.knowledgeBaseMemberTable.role,
      createdAt: schema.knowledgeBaseMemberTable.createdAt,
    })
    .from(schema.knowledgeBaseMemberTable)
    .innerJoin(
      schema.userTable,
      eq(schema.knowledgeBaseMemberTable.userId, schema.userTable.id),
    )
    .where(eq(schema.knowledgeBaseMemberTable.baseId, baseId))
    .orderBy(asc(schema.knowledgeBaseMemberTable.createdAt));

  return rows.map((row) => ({
    ...row,
    role: row.role as KnowledgeRole,
  }));
}
