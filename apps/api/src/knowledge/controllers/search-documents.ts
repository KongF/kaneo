import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import db, { schema } from "../../database";

function likePattern(term: string) {
  return `%${term.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

function toSnippet(content: string, term: string) {
  const text = content
    .replace(/[#>*_`[\]()~]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return "";

  const index = text.toLowerCase().indexOf(term.toLowerCase());
  const start = index > 60 ? index - 60 : 0;
  const slice = text.slice(start, start + 220);
  return `${start > 0 ? "…" : ""}${slice}${
    start + 220 < text.length ? "…" : ""
  }`;
}

type SearchKnowledgeOptions = {
  userId: string;
  all: boolean;
  workspaceVisible: boolean;
};

export default async function searchKnowledgeDocuments(input: {
  workspaceId: string;
  q: string;
  baseId?: string;
  access: SearchKnowledgeOptions;
}) {
  const pattern = likePattern(input.q);
  const tsQuery = sql`websearch_to_tsquery('simple', ${input.q})`;
  const document = sql`to_tsvector('simple', coalesce(${schema.knowledgeDocumentTable.title}, '') || ' ' || coalesce(${schema.knowledgeDocumentTable.content}, ''))`;

  const conditions = [
    eq(schema.knowledgeBaseTable.workspaceId, input.workspaceId),
    or(
      ilike(schema.knowledgeDocumentTable.title, pattern),
      ilike(schema.knowledgeDocumentTable.content, pattern),
      sql`${document} @@ ${tsQuery}`,
    ),
  ];
  if (input.baseId) {
    conditions.push(eq(schema.knowledgeDocumentTable.baseId, input.baseId));
  }

  if (!input.access.all) {
    const access = [
      eq(schema.knowledgeBaseTable.createdBy, input.access.userId),
    ];
    if (input.access.workspaceVisible) {
      access.push(eq(schema.knowledgeBaseTable.visibility, "workspace"));
    }
    access.push(
      inArray(
        schema.knowledgeBaseTable.id,
        db
          .select({ baseId: schema.knowledgeBaseMemberTable.baseId })
          .from(schema.knowledgeBaseMemberTable)
          .where(
            eq(schema.knowledgeBaseMemberTable.userId, input.access.userId),
          ),
      ),
    );
    const accessCondition = or(...access);
    if (accessCondition) conditions.push(accessCondition);
  }

  const rows = await db
    .select({
      id: schema.knowledgeDocumentTable.id,
      baseId: schema.knowledgeDocumentTable.baseId,
      folderId: schema.knowledgeDocumentTable.folderId,
      title: schema.knowledgeDocumentTable.title,
      tags: schema.knowledgeDocumentTable.tags,
      content: sql<string>`left(${schema.knowledgeDocumentTable.content}, 4000)`,
      updatedAt: schema.knowledgeDocumentTable.updatedAt,
    })
    .from(schema.knowledgeDocumentTable)
    .innerJoin(
      schema.knowledgeBaseTable,
      eq(schema.knowledgeDocumentTable.baseId, schema.knowledgeBaseTable.id),
    )
    .where(and(...conditions))
    .orderBy(
      desc(sql`ts_rank(${document}, ${tsQuery})`),
      asc(schema.knowledgeDocumentTable.title),
    )
    .limit(50);

  return rows.map((row) => ({
    id: row.id,
    baseId: row.baseId,
    folderId: row.folderId,
    title: row.title,
    tags: row.tags,
    snippet: toSnippet(row.content, input.q),
    updatedAt: row.updatedAt,
  }));
}
