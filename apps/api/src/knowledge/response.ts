import { responseTimestamp, z } from "../openapi";
import { knowledgeMemberRoleSchema, knowledgeVisibilitySchema } from "./schema";

export const knowledgeBaseSchema = z
  .object({
    id: z.string(),
    workspaceId: z.string(),
    name: z.string(),
    description: z.string(),
    visibility: knowledgeVisibilitySchema,
    createdBy: z.string().nullable(),
    createdAt: responseTimestamp,
    updatedAt: responseTimestamp,
  })
  .openapi("KnowledgeBase");

export const knowledgeBaseSummarySchema = knowledgeBaseSchema
  .extend({ documentCount: z.number(), favorite: z.boolean() })
  .openapi("KnowledgeBaseSummary");

export const knowledgeBaseSummaryListSchema = z.array(
  knowledgeBaseSummarySchema,
);

export const knowledgeFolderSchema = z
  .object({
    id: z.string(),
    baseId: z.string(),
    parentId: z.string().nullable(),
    name: z.string(),
    position: z.number().int(),
  })
  .openapi("KnowledgeFolder");

export const knowledgeDocumentSummarySchema = z
  .object({
    id: z.string(),
    baseId: z.string(),
    folderId: z.string().nullable(),
    title: z.string(),
    tags: z.array(z.string()),
    position: z.number().int(),
    updatedAt: responseTimestamp,
    shareToken: z.string().nullable(),
  })
  .openapi("KnowledgeDocumentSummary");

export const knowledgeBaseDetailSchema = z
  .object({
    base: knowledgeBaseSchema
      .omit({ workspaceId: true })
      .extend({ favorite: z.boolean() }),
    role: knowledgeMemberRoleSchema,
    folders: z.array(knowledgeFolderSchema),
    documents: z.array(knowledgeDocumentSummarySchema),
  })
  .openapi("KnowledgeBaseDetail");

export const knowledgeMemberSchema = z
  .object({
    userId: z.string(),
    name: z.string(),
    email: z.string(),
    image: z.string().nullable(),
    role: knowledgeMemberRoleSchema,
    createdAt: responseTimestamp,
  })
  .openapi("KnowledgeMember");

export const knowledgeMemberListSchema = z.array(knowledgeMemberSchema);

export const knowledgeReorderSchema = z
  .object({ updated: z.number().int() })
  .openapi("KnowledgeReorder");

export const knowledgeDocumentSchema = knowledgeDocumentSummarySchema
  .extend({
    content: z.string(),
    createdBy: z.string().nullable(),
    updatedBy: z.string().nullable(),
    createdByName: z.string().nullable().optional(),
    updatedByName: z.string().nullable().optional(),
    createdAt: responseTimestamp,
  })
  .openapi("KnowledgeDocument");

export const knowledgeSearchResultSchema = z
  .object({
    id: z.string(),
    baseId: z.string(),
    folderId: z.string().nullable(),
    title: z.string(),
    tags: z.array(z.string()),
    snippet: z.string(),
    updatedAt: responseTimestamp,
  })
  .openapi("KnowledgeSearchResult");

export const knowledgeSearchResultListSchema = z.array(
  knowledgeSearchResultSchema,
);

export const knowledgeVersionSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    content: z.string(),
    createdBy: z.string().nullable(),
    createdByName: z.string().nullable().optional(),
    createdAt: responseTimestamp,
  })
  .openapi("KnowledgeVersion");

export const knowledgeVersionListSchema = z.array(knowledgeVersionSchema);

export const knowledgeCommentSchema = z
  .object({
    id: z.string(),
    documentId: z.string(),
    content: z.string(),
    authorId: z.string().nullable(),
    authorName: z.string().nullable().optional(),
    authorImage: z.string().nullable().optional(),
    createdAt: responseTimestamp,
  })
  .openapi("KnowledgeComment");

export const knowledgeCommentListSchema = z.array(knowledgeCommentSchema);

export const knowledgeFavoriteSchema = z
  .object({ favorite: z.boolean() })
  .openapi("KnowledgeFavorite");

export const knowledgeRecentDocumentSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    baseId: z.string(),
    baseName: z.string(),
    folderId: z.string().nullable(),
    viewedAt: responseTimestamp,
  })
  .openapi("KnowledgeRecentDocument");

export const knowledgeRecentDocumentListSchema = z.array(
  knowledgeRecentDocumentSchema,
);

export const knowledgeShareSchema = z
  .object({ shareToken: z.string().nullable() })
  .openapi("KnowledgeShare");

export const knowledgeAssetUploadSchema = z
  .object({
    key: z.string(),
    uploadUrl: z.string(),
    headers: z.record(z.string(), z.string()),
  })
  .openapi("KnowledgeAssetUpload");

export const knowledgeAssetSchema = z
  .object({
    id: z.string(),
    filename: z.string(),
    mimeType: z.string(),
    size: z.number(),
    kind: z.string(),
  })
  .openapi("KnowledgeAsset");

export const publicKnowledgeDocumentSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    content: z.string(),
    tags: z.array(z.string()),
    baseName: z.string(),
    updatedAt: responseTimestamp,
  })
  .openapi("PublicKnowledgeDocument");
