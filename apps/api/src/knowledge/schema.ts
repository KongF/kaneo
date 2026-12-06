import { z } from "../openapi";

const tagSchema = z.string().trim().min(1).max(40);

export const knowledgeWorkspaceIdParam = z.object({
  workspaceId: z.string(),
});

export const knowledgeBaseIdParam = z.object({ baseId: z.string() });
export const knowledgeFolderIdParam = z.object({ folderId: z.string() });
export const knowledgeDocumentIdParam = z.object({ documentId: z.string() });
export const knowledgeDocumentVersionParam = z.object({
  documentId: z.string(),
  versionId: z.string(),
});
export const knowledgeDocumentCommentParam = z.object({
  documentId: z.string(),
  commentId: z.string(),
});
export const knowledgeAssetIdParam = z.object({ id: z.string() });
export const knowledgeMemberParam = z.object({
  baseId: z.string(),
  userId: z.string(),
});

export const knowledgeVisibilitySchema = z.enum([
  "workspace",
  "members",
  "private",
]);
export const knowledgeMemberRoleSchema = z.enum(["viewer", "editor", "admin"]);

export const searchDocumentsQuery = z.object({
  workspaceId: z.string(),
  q: z.string().trim().min(1).max(200),
  baseId: z.string().optional(),
});

export const recentDocumentsQuery = z.object({
  workspaceId: z.string(),
});

export const createKnowledgeCommentBody = z.object({
  content: z.string().trim().min(1).max(20_000),
});

export const createKnowledgeBaseBody = z.object({
  workspaceId: z.string(),
  name: z.string().trim().min(1).max(120),
  description: z.string().max(500).optional(),
  visibility: knowledgeVisibilitySchema.optional(),
});

export const updateKnowledgeBaseBody = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().max(500).optional(),
  visibility: knowledgeVisibilitySchema.optional(),
});

export const addKnowledgeMemberBody = z.object({
  userId: z.string(),
  role: knowledgeMemberRoleSchema,
});

export const updateKnowledgeMemberBody = z.object({
  role: knowledgeMemberRoleSchema,
});

export const reorderKnowledgeBody = z.object({
  folders: z
    .array(
      z.object({
        id: z.string(),
        parentId: z.string().nullable(),
        position: z.number().int().min(0),
      }),
    )
    .max(500)
    .optional(),
  documents: z
    .array(
      z.object({
        id: z.string(),
        folderId: z.string().nullable(),
        position: z.number().int().min(0),
      }),
    )
    .max(2000)
    .optional(),
});

export const createKnowledgeFolderBody = z.object({
  name: z.string().trim().min(1).max(120),
  parentId: z.string().nullable().optional(),
});

export const updateKnowledgeFolderBody = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  parentId: z.string().nullable().optional(),
});

export const createKnowledgeDocumentBody = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  folderId: z.string().nullable().optional(),
  content: z.string().max(2_000_000).optional(),
  tags: z.array(tagSchema).max(20).optional(),
});

export const updateKnowledgeDocumentBody = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  content: z.string().max(2_000_000).optional(),
  tags: z.array(tagSchema).max(20).optional(),
  folderId: z.string().nullable().optional(),
});

export const setKnowledgeShareBody = z.object({
  enabled: z.boolean().optional(),
  regenerate: z.boolean().optional(),
});

export const stageKnowledgeAssetBody = z.object({
  documentId: z.string(),
  filename: z.string().trim().min(1).max(255),
  contentType: z.string().trim().min(1).max(255),
  size: z.number().int().positive(),
});

export const finalizeKnowledgeAssetBody = stageKnowledgeAssetBody.extend({
  key: z.string().min(1),
});
