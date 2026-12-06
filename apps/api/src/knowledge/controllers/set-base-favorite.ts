import { and, eq } from "drizzle-orm";
import db, { schema } from "../../database";

export default async function setKnowledgeBaseFavorite(
  baseId: string,
  userId: string,
  favorite: boolean,
) {
  if (favorite) {
    await db
      .insert(schema.knowledgeBaseFavoriteTable)
      .values({ baseId, userId })
      .onConflictDoNothing();
  } else {
    await db
      .delete(schema.knowledgeBaseFavoriteTable)
      .where(
        and(
          eq(schema.knowledgeBaseFavoriteTable.baseId, baseId),
          eq(schema.knowledgeBaseFavoriteTable.userId, userId),
        ),
      );
  }

  return { favorite };
}
