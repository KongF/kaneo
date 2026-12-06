import { and, desc, eq, inArray, or } from "drizzle-orm";
import db, { schema } from "../../database";

type ListRecentDocumentsOptions = {
  workspaceId: string;
  userId: string;
  all: boolean;
  workspaceVisible: boolean;
};

const RECENT_LIMIT = 20;

export default async function listRecentKnowledgeDocuments(
  options: ListRecentDocumentsOptions,
) {
  const access = [eq(schema.knowledgeBaseTable.createdBy, options.userId)];

  if (options.workspaceVisible) {
    access.push(eq(schema.knowledgeBaseTable.visibility, "workspace"));
  }

  access.push(
    inArray(
      schema.knowledgeBaseTable.id,
      db
        .select({ baseId: schema.knowledgeBaseMemberTable.baseId })
        .from(schema.knowledgeBaseMemberTable)
        .where(eq(schema.knowledgeBaseMemberTable.userId, options.userId)),
    ),
  );

  const accessCondition = or(...access);
  const baseConditions = [
    eq(schema.knowledgeBaseTable.workspaceId, options.workspaceId),
  ];
  if (!options.all && accessCondition) baseConditions.push(accessCondition);

  const accessibleBases = db
    .select({ id: schema.knowledgeBaseTable.id })
    .from(schema.knowledgeBaseTable)
    .where(and(...baseConditions));

  return db
    .select({
      id: schema.knowledgeDocumentTable.id,
      title: schema.knowledgeDocumentTable.title,
      baseId: schema.knowledgeDocumentTable.baseId,
      baseName: schema.knowledgeBaseTable.name,
      folderId: schema.knowledgeDocumentTable.folderId,
      viewedAt: schema.knowledgeDocumentViewTable.viewedAt,
    })
    .from(schema.knowledgeDocumentViewTable)
    .innerJoin(
      schema.knowledgeDocumentTable,
      eq(
        schema.knowledgeDocumentViewTable.documentId,
        schema.knowledgeDocumentTable.id,
      ),
    )
    .innerJoin(
      schema.knowledgeBaseTable,
      eq(schema.knowledgeDocumentTable.baseId, schema.knowledgeBaseTable.id),
    )
    .where(
      and(
        eq(schema.knowledgeDocumentViewTable.userId, options.userId),
        inArray(schema.knowledgeDocumentTable.baseId, accessibleBases),
      ),
    )
    .orderBy(desc(schema.knowledgeDocumentViewTable.viewedAt))
    .limit(RECENT_LIMIT);
}
