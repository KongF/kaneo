import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../database";
import {
  apiRouter,
  type BaseVariables,
  createRoute,
  errorResponse,
  jsonResponse,
} from "../openapi";
import {
  requireApiKeyScope,
  requireWorkspacePermission,
} from "../utils/require-workspace-permission";
import { workspaceAccess } from "../utils/workspace-access-middleware";
import {
  knowledgeListScope,
  type KnowledgeRole,
  requireKnowledgeAccess,
} from "./access";
import addKnowledgeMember from "./controllers/add-member";
import knowledgeAssetResponse from "./controllers/asset-response";
import createKnowledgeBase from "./controllers/create-base";
import createKnowledgeDocumentComment from "./controllers/create-document-comment";
import createKnowledgeDocument from "./controllers/create-document";
import createKnowledgeFolder from "./controllers/create-folder";
import deleteKnowledgeBase from "./controllers/delete-base";
import deleteKnowledgeDocumentComment from "./controllers/delete-document-comment";
import deleteKnowledgeDocument from "./controllers/delete-document";
import deleteKnowledgeFolder from "./controllers/delete-folder";
import finalizeKnowledgeAsset from "./controllers/finalize-asset";
import getKnowledgeBase from "./controllers/get-base";
import getKnowledgeDocument from "./controllers/get-document";
import listKnowledgeBases from "./controllers/list-bases";
import listKnowledgeDocumentComments from "./controllers/list-document-comments";
import listKnowledgeDocumentVersions from "./controllers/list-document-versions";
import listKnowledgeMembers from "./controllers/list-members";
import listRecentKnowledgeDocuments from "./controllers/list-recent-documents";
import recordKnowledgeDocumentView from "./controllers/record-document-view";
import removeKnowledgeMember from "./controllers/remove-member";
import reorderKnowledge from "./controllers/reorder-knowledge";
import restoreKnowledgeDocumentVersion from "./controllers/restore-document-version";
import searchKnowledgeDocuments from "./controllers/search-documents";
import setKnowledgeBaseFavorite from "./controllers/set-base-favorite";
import setKnowledgeDocumentShare from "./controllers/share-document";
import stageKnowledgeAsset from "./controllers/stage-asset";
import updateKnowledgeBase from "./controllers/update-base";
import updateKnowledgeDocument from "./controllers/update-document";
import updateKnowledgeFolder from "./controllers/update-folder";
import updateKnowledgeMember from "./controllers/update-member";
import {
  knowledgeAssetSchema,
  knowledgeAssetUploadSchema,
  knowledgeBaseDetailSchema,
  knowledgeBaseSchema,
  knowledgeBaseSummaryListSchema,
  knowledgeCommentListSchema,
  knowledgeCommentSchema,
  knowledgeDocumentSchema,
  knowledgeFavoriteSchema,
  knowledgeFolderSchema,
  knowledgeMemberListSchema,
  knowledgeMemberSchema,
  knowledgeRecentDocumentListSchema,
  knowledgeReorderSchema,
  knowledgeSearchResultListSchema,
  knowledgeShareSchema,
  knowledgeVersionListSchema,
} from "./response";
import {
  addKnowledgeMemberBody,
  createKnowledgeBaseBody,
  createKnowledgeCommentBody,
  createKnowledgeDocumentBody,
  createKnowledgeFolderBody,
  finalizeKnowledgeAssetBody,
  knowledgeAssetIdParam,
  knowledgeBaseIdParam,
  knowledgeDocumentCommentParam,
  knowledgeDocumentIdParam,
  knowledgeDocumentVersionParam,
  knowledgeFolderIdParam,
  knowledgeMemberParam,
  knowledgeWorkspaceIdParam,
  recentDocumentsQuery,
  reorderKnowledgeBody,
  searchDocumentsQuery,
  setKnowledgeShareBody,
  stageKnowledgeAssetBody,
  updateKnowledgeBaseBody,
  updateKnowledgeDocumentBody,
  updateKnowledgeFolderBody,
  updateKnowledgeMemberBody,
} from "./schema";

const listBasesRoute = createRoute({
  method: "get",
  operationId: "listKnowledgeBases",
  path: "/workspace/{workspaceId}",
  tags: ["Knowledge"],
  summary: "List knowledge bases",
  middleware: [
    workspaceAccess.fromParam("workspaceId"),
    requireApiKeyScope({ knowledge: ["read"] }),
  ] as const,
  request: { params: knowledgeWorkspaceIdParam },
  responses: {
    200: jsonResponse("Knowledge bases", knowledgeBaseSummaryListSchema),
    403: errorResponse("Missing knowledge:read permission"),
    404: errorResponse("Workspace not found"),
  },
});

const searchRoute = createRoute({
  method: "get",
  operationId: "searchKnowledgeDocuments",
  path: "/search",
  tags: ["Knowledge"],
  summary: "Search knowledge documents",
  description:
    "Search document titles and bodies. PostgreSQL full-text search is combined with a substring match so CJK text is found too.",
  middleware: [
    workspaceAccess.fromQuery("workspaceId"),
    requireApiKeyScope({ knowledge: ["read"] }),
  ] as const,
  request: { query: searchDocumentsQuery },
  responses: {
    200: jsonResponse(
      "Matching knowledge documents",
      knowledgeSearchResultListSchema,
    ),
    400: errorResponse("Invalid search query"),
    403: errorResponse("Missing knowledge:read permission"),
    404: errorResponse("Workspace not found"),
  },
});

const recentDocumentsRoute = createRoute({
  method: "get",
  operationId: "listRecentKnowledgeDocuments",
  path: "/recent",
  tags: ["Knowledge"],
  summary: "List recently viewed knowledge documents",
  middleware: [
    workspaceAccess.fromQuery("workspaceId"),
    requireApiKeyScope({ knowledge: ["read"] }),
  ] as const,
  request: { query: recentDocumentsQuery },
  responses: {
    200: jsonResponse(
      "Recently viewed documents",
      knowledgeRecentDocumentListSchema,
    ),
    403: errorResponse("Missing knowledge:read permission"),
    404: errorResponse("Workspace not found"),
  },
});

const createBaseRoute = createRoute({
  method: "post",
  operationId: "createKnowledgeBase",
  path: "/",
  tags: ["Knowledge"],
  summary: "Create knowledge base",
  middleware: [
    workspaceAccess.fromBody("workspaceId"),
    requireWorkspacePermission({ knowledge: ["create"] }),
  ] as const,
  request: {
    body: {
      required: true,
      content: { "application/json": { schema: createKnowledgeBaseBody } },
    },
  },
  responses: {
    200: jsonResponse("Knowledge base created", knowledgeBaseSchema),
    400: errorResponse("Invalid body"),
    403: errorResponse("Missing knowledge:create permission"),
    404: errorResponse("Workspace not found"),
  },
});

const getBaseRoute = createRoute({
  method: "get",
  operationId: "getKnowledgeBase",
  path: "/{baseId}",
  tags: ["Knowledge"],
  summary: "Get knowledge base with folders and documents",
  middleware: [
    workspaceAccess.fromKnowledgeBase(),
    requireKnowledgeAccess({
      minRole: "viewer",
      permissions: { knowledge: ["read"] },
    }),
  ] as const,
  request: { params: knowledgeBaseIdParam },
  responses: {
    200: jsonResponse("Knowledge base detail", knowledgeBaseDetailSchema),
    403: errorResponse("Missing knowledge:read permission"),
    404: errorResponse("Knowledge base not found"),
  },
});

const updateBaseRoute = createRoute({
  method: "put",
  operationId: "updateKnowledgeBase",
  path: "/{baseId}",
  tags: ["Knowledge"],
  summary: "Update knowledge base",
  middleware: [
    workspaceAccess.fromKnowledgeBase(),
    requireKnowledgeAccess({
      minRole: "admin",
      permissions: { knowledge: ["update"] },
    }),
  ] as const,
  request: {
    params: knowledgeBaseIdParam,
    body: {
      required: true,
      content: { "application/json": { schema: updateKnowledgeBaseBody } },
    },
  },
  responses: {
    200: jsonResponse("Knowledge base updated", knowledgeBaseSchema),
    400: errorResponse("Invalid body"),
    403: errorResponse("Missing knowledge:update permission"),
    404: errorResponse("Knowledge base not found"),
  },
});

const deleteBaseRoute = createRoute({
  method: "delete",
  operationId: "deleteKnowledgeBase",
  path: "/{baseId}",
  tags: ["Knowledge"],
  summary: "Delete knowledge base",
  middleware: [
    workspaceAccess.fromKnowledgeBase(),
    requireKnowledgeAccess({
      minRole: "admin",
      permissions: { knowledge: ["delete"] },
    }),
  ] as const,
  request: { params: knowledgeBaseIdParam },
  responses: {
    200: jsonResponse(
      "Deleted knowledge base id",
      knowledgeBaseSchema.pick({ id: true }),
    ),
    403: errorResponse("Missing knowledge:delete permission"),
    404: errorResponse("Knowledge base not found"),
  },
});

const favoriteBaseRoute = createRoute({
  method: "post",
  operationId: "addKnowledgeBaseFavorite",
  path: "/{baseId}/favorite",
  tags: ["Knowledge"],
  summary: "Add a knowledge base to favorites",
  middleware: [
    workspaceAccess.fromKnowledgeBase(),
    requireKnowledgeAccess({
      minRole: "viewer",
      permissions: { knowledge: ["read"] },
    }),
  ] as const,
  request: { params: knowledgeBaseIdParam },
  responses: {
    200: jsonResponse("Favorite state", knowledgeFavoriteSchema),
    403: errorResponse("Missing knowledge:read permission"),
    404: errorResponse("Knowledge base not found"),
  },
});

const unfavoriteBaseRoute = createRoute({
  method: "delete",
  operationId: "removeKnowledgeBaseFavorite",
  path: "/{baseId}/favorite",
  tags: ["Knowledge"],
  summary: "Remove a knowledge base from favorites",
  middleware: [
    workspaceAccess.fromKnowledgeBase(),
    requireKnowledgeAccess({
      minRole: "viewer",
      permissions: { knowledge: ["read"] },
    }),
  ] as const,
  request: { params: knowledgeBaseIdParam },
  responses: {
    200: jsonResponse("Favorite state", knowledgeFavoriteSchema),
    403: errorResponse("Missing knowledge:read permission"),
    404: errorResponse("Knowledge base not found"),
  },
});

const listMembersRoute = createRoute({
  method: "get",
  operationId: "listKnowledgeMembers",
  path: "/{baseId}/members",
  tags: ["Knowledge"],
  summary: "List knowledge base members and their roles",
  middleware: [
    workspaceAccess.fromKnowledgeBase(),
    requireKnowledgeAccess({
      minRole: "admin",
      permissions: { knowledge: ["read"] },
    }),
  ] as const,
  request: { params: knowledgeBaseIdParam },
  responses: {
    200: jsonResponse("Knowledge base members", knowledgeMemberListSchema),
    403: errorResponse("Missing knowledge base admin role"),
    404: errorResponse("Knowledge base not found"),
  },
});

const addMemberRoute = createRoute({
  method: "post",
  operationId: "addKnowledgeMember",
  path: "/{baseId}/members",
  tags: ["Knowledge"],
  summary: "Add or update a knowledge base member",
  middleware: [
    workspaceAccess.fromKnowledgeBase(),
    requireKnowledgeAccess({
      minRole: "admin",
      permissions: { knowledge: ["update"] },
    }),
  ] as const,
  request: {
    params: knowledgeBaseIdParam,
    body: {
      required: true,
      content: { "application/json": { schema: addKnowledgeMemberBody } },
    },
  },
  responses: {
    200: jsonResponse("Knowledge base member", knowledgeMemberSchema),
    400: errorResponse("User is not a member of this workspace"),
    403: errorResponse("Missing knowledge base admin role"),
    404: errorResponse("Knowledge base not found"),
  },
});

const updateMemberRoute = createRoute({
  method: "put",
  operationId: "updateKnowledgeMember",
  path: "/{baseId}/members/{userId}",
  tags: ["Knowledge"],
  summary: "Change a knowledge base member role",
  middleware: [
    workspaceAccess.fromKnowledgeBase("baseId"),
    requireKnowledgeAccess({
      minRole: "admin",
      permissions: { knowledge: ["update"] },
    }),
  ] as const,
  request: {
    params: knowledgeMemberParam,
    body: {
      required: true,
      content: { "application/json": { schema: updateKnowledgeMemberBody } },
    },
  },
  responses: {
    200: jsonResponse("Knowledge base member", knowledgeMemberSchema),
    400: errorResponse("The creator must stay an admin"),
    403: errorResponse("Missing knowledge base admin role"),
    404: errorResponse("Knowledge member not found"),
  },
});

const removeMemberRoute = createRoute({
  method: "delete",
  operationId: "removeKnowledgeMember",
  path: "/{baseId}/members/{userId}",
  tags: ["Knowledge"],
  summary: "Remove a knowledge base member",
  middleware: [
    workspaceAccess.fromKnowledgeBase("baseId"),
    requireKnowledgeAccess({
      minRole: "admin",
      permissions: { knowledge: ["update"] },
    }),
  ] as const,
  request: { params: knowledgeMemberParam },
  responses: {
    200: jsonResponse(
      "Removed member id",
      knowledgeMemberSchema.pick({ userId: true }),
    ),
    400: errorResponse("The creator cannot be removed"),
    403: errorResponse("Missing knowledge base admin role"),
    404: errorResponse("Knowledge member not found"),
  },
});

const reorderRoute = createRoute({
  method: "put",
  operationId: "reorderKnowledge",
  path: "/{baseId}/reorder",
  tags: ["Knowledge"],
  summary: "Reorder folders and documents, or move them between folders",
  middleware: [
    workspaceAccess.fromKnowledgeBase(),
    requireKnowledgeAccess({
      minRole: "editor",
      permissions: { knowledge: ["update"] },
    }),
  ] as const,
  request: {
    params: knowledgeBaseIdParam,
    body: {
      required: true,
      content: { "application/json": { schema: reorderKnowledgeBody } },
    },
  },
  responses: {
    200: jsonResponse("Reorder result", knowledgeReorderSchema),
    400: errorResponse("Invalid folder or document move"),
    403: errorResponse("Missing knowledge base editor role"),
    404: errorResponse("Knowledge base not found"),
  },
});

const createFolderRoute = createRoute({
  method: "post",
  operationId: "createKnowledgeFolder",
  path: "/{baseId}/folder",
  tags: ["Knowledge"],
  summary: "Create folder",
  middleware: [
    workspaceAccess.fromKnowledgeBase(),
    requireKnowledgeAccess({
      minRole: "editor",
      permissions: { knowledge: ["create"] },
    }),
  ] as const,
  request: {
    params: knowledgeBaseIdParam,
    body: {
      required: true,
      content: { "application/json": { schema: createKnowledgeFolderBody } },
    },
  },
  responses: {
    200: jsonResponse("Folder created", knowledgeFolderSchema),
    400: errorResponse("Invalid body or parent folder"),
    403: errorResponse("Missing knowledge:create permission"),
    404: errorResponse("Knowledge base not found"),
  },
});

const updateFolderRoute = createRoute({
  method: "put",
  operationId: "updateKnowledgeFolder",
  path: "/folder/{folderId}",
  tags: ["Knowledge"],
  summary: "Rename or move a folder",
  middleware: [
    workspaceAccess.fromKnowledgeFolder(),
    requireKnowledgeAccess({
      minRole: "editor",
      permissions: { knowledge: ["update"] },
    }),
  ] as const,
  request: {
    params: knowledgeFolderIdParam,
    body: {
      required: true,
      content: { "application/json": { schema: updateKnowledgeFolderBody } },
    },
  },
  responses: {
    200: jsonResponse("Folder updated", knowledgeFolderSchema),
    400: errorResponse("Invalid body, parent folder, or move cycle"),
    403: errorResponse("Missing knowledge:update permission"),
    404: errorResponse("Knowledge folder not found"),
  },
});

const deleteFolderRoute = createRoute({
  method: "delete",
  operationId: "deleteKnowledgeFolder",
  path: "/folder/{folderId}",
  tags: ["Knowledge"],
  summary: "Delete a folder",
  description:
    "Delete a folder and its subfolders. Documents inside move back to the base root.",
  middleware: [
    workspaceAccess.fromKnowledgeFolder(),
    requireKnowledgeAccess({
      minRole: "editor",
      permissions: { knowledge: ["delete"] },
    }),
  ] as const,
  request: { params: knowledgeFolderIdParam },
  responses: {
    200: jsonResponse(
      "Deleted folder id",
      knowledgeFolderSchema.pick({ id: true }),
    ),
    403: errorResponse("Missing knowledge:delete permission"),
    404: errorResponse("Knowledge folder not found"),
  },
});

const createDocumentRoute = createRoute({
  method: "post",
  operationId: "createKnowledgeDocument",
  path: "/{baseId}/document",
  tags: ["Knowledge"],
  summary: "Create document",
  middleware: [
    workspaceAccess.fromKnowledgeBase(),
    requireKnowledgeAccess({
      minRole: "editor",
      permissions: { knowledge: ["create"] },
    }),
  ] as const,
  request: {
    params: knowledgeBaseIdParam,
    body: {
      required: true,
      content: { "application/json": { schema: createKnowledgeDocumentBody } },
    },
  },
  responses: {
    200: jsonResponse("Document created", knowledgeDocumentSchema),
    400: errorResponse("Invalid body or folder"),
    403: errorResponse("Missing knowledge:create permission"),
    404: errorResponse("Knowledge base not found"),
  },
});

const getDocumentRoute = createRoute({
  method: "get",
  operationId: "getKnowledgeDocument",
  path: "/document/{documentId}",
  tags: ["Knowledge"],
  summary: "Get document",
  middleware: [
    workspaceAccess.fromKnowledgeDocument(),
    requireKnowledgeAccess({
      minRole: "viewer",
      permissions: { knowledge: ["read"] },
    }),
  ] as const,
  request: { params: knowledgeDocumentIdParam },
  responses: {
    200: jsonResponse("Knowledge document", knowledgeDocumentSchema),
    403: errorResponse("Missing knowledge:read permission"),
    404: errorResponse("Knowledge document not found"),
  },
});

const updateDocumentRoute = createRoute({
  method: "put",
  operationId: "updateKnowledgeDocument",
  path: "/document/{documentId}",
  tags: ["Knowledge"],
  summary: "Update document",
  middleware: [
    workspaceAccess.fromKnowledgeDocument(),
    requireKnowledgeAccess({
      minRole: "editor",
      permissions: { knowledge: ["update"] },
    }),
  ] as const,
  request: {
    params: knowledgeDocumentIdParam,
    body: {
      required: true,
      content: { "application/json": { schema: updateKnowledgeDocumentBody } },
    },
  },
  responses: {
    200: jsonResponse("Document updated", knowledgeDocumentSchema),
    400: errorResponse("Invalid body or folder"),
    403: errorResponse("Missing knowledge:update permission"),
    404: errorResponse("Knowledge document not found"),
  },
});

const deleteDocumentRoute = createRoute({
  method: "delete",
  operationId: "deleteKnowledgeDocument",
  path: "/document/{documentId}",
  tags: ["Knowledge"],
  summary: "Delete document",
  middleware: [
    workspaceAccess.fromKnowledgeDocument(),
    requireKnowledgeAccess({
      minRole: "editor",
      permissions: { knowledge: ["delete"] },
    }),
  ] as const,
  request: { params: knowledgeDocumentIdParam },
  responses: {
    200: jsonResponse(
      "Deleted document id",
      knowledgeDocumentSchema.pick({ id: true }),
    ),
    403: errorResponse("Missing knowledge:delete permission"),
    404: errorResponse("Knowledge document not found"),
  },
});

const listDocumentVersionsRoute = createRoute({
  method: "get",
  operationId: "listKnowledgeDocumentVersions",
  path: "/document/{documentId}/versions",
  tags: ["Knowledge"],
  summary: "List document version history",
  middleware: [
    workspaceAccess.fromKnowledgeDocument(),
    requireKnowledgeAccess({
      minRole: "viewer",
      permissions: { knowledge: ["read"] },
    }),
  ] as const,
  request: { params: knowledgeDocumentIdParam },
  responses: {
    200: jsonResponse("Document versions", knowledgeVersionListSchema),
    403: errorResponse("Missing knowledge:read permission"),
    404: errorResponse("Knowledge document not found"),
  },
});

const restoreDocumentVersionRoute = createRoute({
  method: "post",
  operationId: "restoreKnowledgeDocumentVersion",
  path: "/document/{documentId}/versions/{versionId}/restore",
  tags: ["Knowledge"],
  summary: "Restore a document to an earlier version",
  middleware: [
    workspaceAccess.fromKnowledgeDocument(),
    requireKnowledgeAccess({
      minRole: "editor",
      permissions: { knowledge: ["update"] },
    }),
  ] as const,
  request: { params: knowledgeDocumentVersionParam },
  responses: {
    200: jsonResponse("Restored document", knowledgeDocumentSchema),
    403: errorResponse("Missing knowledge:update permission"),
    404: errorResponse("Knowledge document or version not found"),
  },
});

const listDocumentCommentsRoute = createRoute({
  method: "get",
  operationId: "listKnowledgeDocumentComments",
  path: "/document/{documentId}/comments",
  tags: ["Knowledge"],
  summary: "List document comments",
  middleware: [
    workspaceAccess.fromKnowledgeDocument(),
    requireKnowledgeAccess({
      minRole: "viewer",
      permissions: { knowledge: ["read"] },
    }),
  ] as const,
  request: { params: knowledgeDocumentIdParam },
  responses: {
    200: jsonResponse("Document comments", knowledgeCommentListSchema),
    403: errorResponse("Missing knowledge:read permission"),
    404: errorResponse("Knowledge document not found"),
  },
});

const createDocumentCommentRoute = createRoute({
  method: "post",
  operationId: "createKnowledgeDocumentComment",
  path: "/document/{documentId}/comments",
  tags: ["Knowledge"],
  summary: "Comment on a document",
  middleware: [
    workspaceAccess.fromKnowledgeDocument(),
    requireKnowledgeAccess({
      minRole: "editor",
      permissions: { knowledge: ["update"] },
    }),
  ] as const,
  request: {
    params: knowledgeDocumentIdParam,
    body: {
      required: true,
      content: { "application/json": { schema: createKnowledgeCommentBody } },
    },
  },
  responses: {
    200: jsonResponse("Created comment", knowledgeCommentSchema),
    400: errorResponse("Invalid comment"),
    403: errorResponse("Missing knowledge:update permission"),
    404: errorResponse("Knowledge document not found"),
  },
});

const deleteDocumentCommentRoute = createRoute({
  method: "delete",
  operationId: "deleteKnowledgeDocumentComment",
  path: "/document/{documentId}/comments/{commentId}",
  tags: ["Knowledge"],
  summary: "Delete a document comment",
  middleware: [
    workspaceAccess.fromKnowledgeDocument(),
    requireKnowledgeAccess({
      minRole: "viewer",
      permissions: { knowledge: ["read"] },
    }),
  ] as const,
  request: { params: knowledgeDocumentCommentParam },
  responses: {
    200: jsonResponse(
      "Deleted comment id",
      knowledgeCommentSchema.pick({ id: true }),
    ),
    403: errorResponse("Only the author or a knowledge base admin can delete"),
    404: errorResponse("Knowledge comment not found"),
  },
});

const recordDocumentViewRoute = createRoute({
  method: "post",
  operationId: "recordKnowledgeDocumentView",
  path: "/document/{documentId}/view",
  tags: ["Knowledge"],
  summary: "Record that the current user viewed a document",
  middleware: [
    workspaceAccess.fromKnowledgeDocument(),
    requireKnowledgeAccess({
      minRole: "viewer",
      permissions: { knowledge: ["read"] },
    }),
  ] as const,
  request: { params: knowledgeDocumentIdParam },
  responses: {
    200: jsonResponse(
      "View recorded",
      knowledgeDocumentSchema.pick({ id: true }),
    ),
    403: errorResponse("Missing knowledge:read permission"),
    404: errorResponse("Knowledge document not found"),
  },
});

const shareDocumentRoute = createRoute({
  method: "post",
  operationId: "setKnowledgeDocumentShare",
  path: "/document/{documentId}/share",
  tags: ["Knowledge"],
  summary: "Enable, disable, or regenerate a read-only share link",
  middleware: [
    workspaceAccess.fromKnowledgeDocument(),
    requireKnowledgeAccess({
      minRole: "editor",
      permissions: { knowledge: ["share"] },
    }),
  ] as const,
  request: {
    params: knowledgeDocumentIdParam,
    body: {
      required: true,
      content: { "application/json": { schema: setKnowledgeShareBody } },
    },
  },
  responses: {
    200: jsonResponse("Share token", knowledgeShareSchema),
    403: errorResponse("Missing knowledge:share permission"),
    404: errorResponse("Knowledge document not found"),
  },
});

const stageAssetRoute = createRoute({
  method: "post",
  operationId: "stageKnowledgeAsset",
  path: "/asset",
  tags: ["Knowledge"],
  summary: "Prepare a knowledge attachment upload",
  middleware: [
    workspaceAccess.fromKnowledgeDocument("documentId"),
    requireKnowledgeAccess({
      minRole: "editor",
      permissions: { knowledge: ["update"] },
    }),
  ] as const,
  request: {
    body: {
      required: true,
      content: { "application/json": { schema: stageKnowledgeAssetBody } },
    },
  },
  responses: {
    200: jsonResponse("Presigned upload", knowledgeAssetUploadSchema),
    400: errorResponse("Invalid upload"),
    403: errorResponse("Missing knowledge:update permission"),
    404: errorResponse("Knowledge document not found"),
    503: errorResponse("File uploads are not configured"),
  },
});

const finalizeAssetRoute = createRoute({
  method: "post",
  operationId: "finalizeKnowledgeAsset",
  path: "/asset/finalize",
  tags: ["Knowledge"],
  summary: "Finish a knowledge attachment upload",
  middleware: [
    workspaceAccess.fromKnowledgeDocument("documentId"),
    requireKnowledgeAccess({
      minRole: "editor",
      permissions: { knowledge: ["update"] },
    }),
  ] as const,
  request: {
    body: {
      required: true,
      content: { "application/json": { schema: finalizeKnowledgeAssetBody } },
    },
  },
  responses: {
    200: jsonResponse("Stored attachment", knowledgeAssetSchema),
    400: errorResponse("Invalid upload or upload key"),
    403: errorResponse("Missing knowledge:update permission"),
    404: errorResponse("Knowledge document not found"),
    503: errorResponse("Unable to verify the upload"),
  },
});

const getAssetRoute = createRoute({
  method: "get",
  operationId: "getKnowledgeAsset",
  path: "/asset/{id}",
  tags: ["Knowledge"],
  summary: "Download a knowledge attachment",
  middleware: [
    workspaceAccess.fromKnowledgeAsset(),
    requireKnowledgeAccess({
      minRole: "viewer",
      permissions: { knowledge: ["read"] },
    }),
  ] as const,
  request: { params: knowledgeAssetIdParam },
  responses: {
    200: {
      description: "The attachment binary stream",
      content: { "*/*": { schema: { type: "string", format: "binary" } } },
    },
    403: errorResponse("Missing knowledge:read permission"),
    404: errorResponse("Attachment not found"),
  },
});

const knowledge = apiRouter<
  BaseVariables & {
    workspaceId: string;
    knowledgeBaseId: string;
    knowledgeRole: KnowledgeRole;
  }
>()
  .openapi(listBasesRoute, async (c) => {
    const { workspaceId } = c.req.valid("param");
    const scope = await knowledgeListScope(c, workspaceId);
    return c.json(await listKnowledgeBases(workspaceId, scope), 200);
  })
  .openapi(searchRoute, async (c) => {
    const query = c.req.valid("query");
    const access = await knowledgeListScope(c, query.workspaceId);
    return c.json(await searchKnowledgeDocuments({ ...query, access }), 200);
  })
  .openapi(recentDocumentsRoute, async (c) => {
    const { workspaceId } = c.req.valid("query");
    const scope = await knowledgeListScope(c, workspaceId);
    return c.json(
      await listRecentKnowledgeDocuments({ workspaceId, ...scope }),
      200,
    );
  })
  .openapi(createBaseRoute, async (c) => {
    const { workspaceId, ...body } = c.req.valid("json");
    return c.json(
      await createKnowledgeBase({ workspaceId, ...body }, c.get("userId")),
      200,
    );
  })
  .openapi(getBaseRoute, async (c) =>
    c.json(
      await getKnowledgeBase(
        c.req.valid("param").baseId,
        c.get("knowledgeRole"),
        c.get("userId"),
      ),
      200,
    ),
  )
  .openapi(updateBaseRoute, async (c) =>
    c.json(
      await updateKnowledgeBase(
        c.req.valid("param").baseId,
        c.req.valid("json"),
        c.get("userId"),
      ),
      200,
    ),
  )
  .openapi(deleteBaseRoute, async (c) =>
    c.json(await deleteKnowledgeBase(c.req.valid("param").baseId), 200),
  )
  .openapi(favoriteBaseRoute, async (c) =>
    c.json(
      await setKnowledgeBaseFavorite(
        c.req.valid("param").baseId,
        c.get("userId"),
        true,
      ),
      200,
    ),
  )
  .openapi(unfavoriteBaseRoute, async (c) =>
    c.json(
      await setKnowledgeBaseFavorite(
        c.req.valid("param").baseId,
        c.get("userId"),
        false,
      ),
      200,
    ),
  )
  .openapi(listMembersRoute, async (c) =>
    c.json(await listKnowledgeMembers(c.req.valid("param").baseId), 200),
  )
  .openapi(addMemberRoute, async (c) =>
    c.json(
      await addKnowledgeMember(
        c.req.valid("param").baseId,
        c.req.valid("json"),
        c.get("userId"),
      ),
      200,
    ),
  )
  .openapi(updateMemberRoute, async (c) => {
    const { baseId, userId } = c.req.valid("param");
    return c.json(
      await updateKnowledgeMember(baseId, userId, c.req.valid("json").role),
      200,
    );
  })
  .openapi(removeMemberRoute, async (c) => {
    const { baseId, userId } = c.req.valid("param");
    return c.json(await removeKnowledgeMember(baseId, userId), 200);
  })
  .openapi(reorderRoute, async (c) =>
    c.json(
      await reorderKnowledge(
        c.req.valid("param").baseId,
        c.req.valid("json"),
        c.get("userId"),
      ),
      200,
    ),
  )
  .openapi(createFolderRoute, async (c) => {
    const { baseId } = c.req.valid("param");
    return c.json(
      await createKnowledgeFolder(
        { baseId, ...c.req.valid("json") },
        c.get("userId"),
      ),
      200,
    );
  })
  .openapi(updateFolderRoute, async (c) =>
    c.json(
      await updateKnowledgeFolder(
        c.req.valid("param").folderId,
        c.req.valid("json"),
        c.get("userId"),
      ),
      200,
    ),
  )
  .openapi(deleteFolderRoute, async (c) =>
    c.json(await deleteKnowledgeFolder(c.req.valid("param").folderId), 200),
  )
  .openapi(createDocumentRoute, async (c) => {
    const { baseId } = c.req.valid("param");
    return c.json(
      await createKnowledgeDocument(
        { baseId, ...c.req.valid("json") },
        c.get("userId"),
      ),
      200,
    );
  })
  .openapi(getDocumentRoute, async (c) =>
    c.json(await getKnowledgeDocument(c.req.valid("param").documentId), 200),
  )
  .openapi(updateDocumentRoute, async (c) =>
    c.json(
      await updateKnowledgeDocument(
        c.req.valid("param").documentId,
        c.req.valid("json"),
        c.get("userId"),
      ),
      200,
    ),
  )
  .openapi(deleteDocumentRoute, async (c) =>
    c.json(await deleteKnowledgeDocument(c.req.valid("param").documentId), 200),
  )
  .openapi(listDocumentVersionsRoute, async (c) =>
    c.json(
      await listKnowledgeDocumentVersions(c.req.valid("param").documentId),
      200,
    ),
  )
  .openapi(restoreDocumentVersionRoute, async (c) => {
    const { documentId, versionId } = c.req.valid("param");
    return c.json(
      await restoreKnowledgeDocumentVersion(
        documentId,
        versionId,
        c.get("userId"),
      ),
      200,
    );
  })
  .openapi(listDocumentCommentsRoute, async (c) =>
    c.json(
      await listKnowledgeDocumentComments(c.req.valid("param").documentId),
      200,
    ),
  )
  .openapi(createDocumentCommentRoute, async (c) =>
    c.json(
      await createKnowledgeDocumentComment(
        c.req.valid("param").documentId,
        c.get("workspaceId"),
        c.req.valid("json").content,
        c.get("userId"),
      ),
      200,
    ),
  )
  .openapi(deleteDocumentCommentRoute, async (c) => {
    const { documentId, commentId } = c.req.valid("param");
    return c.json(
      await deleteKnowledgeDocumentComment(
        documentId,
        commentId,
        c.get("userId"),
        c.get("knowledgeRole") === "admin",
      ),
      200,
    );
  })
  .openapi(recordDocumentViewRoute, async (c) => {
    const { documentId } = c.req.valid("param");
    await recordKnowledgeDocumentView(documentId, c.get("userId"));
    return c.json({ id: documentId }, 200);
  })
  .openapi(shareDocumentRoute, async (c) =>
    c.json(
      await setKnowledgeDocumentShare(
        c.req.valid("param").documentId,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(stageAssetRoute, async (c) => {
    const body = c.req.valid("json");
    return c.json(
      await stageKnowledgeAsset({ workspaceId: c.get("workspaceId"), ...body }),
      200,
    );
  })
  .openapi(finalizeAssetRoute, async (c) => {
    const body = c.req.valid("json");
    return c.json(
      await finalizeKnowledgeAsset(
        { workspaceId: c.get("workspaceId"), ...body },
        c.get("userId"),
      ),
      200,
    );
  })
  .openapi(getAssetRoute, async (c) => {
    const { id } = c.req.valid("param");
    const [asset] = await db
      .select({
        objectKey: schema.knowledgeAssetTable.objectKey,
        mimeType: schema.knowledgeAssetTable.mimeType,
        filename: schema.knowledgeAssetTable.filename,
      })
      .from(schema.knowledgeAssetTable)
      .where(eq(schema.knowledgeAssetTable.id, id))
      .limit(1);

    if (!asset) {
      throw new HTTPException(404, { message: "Attachment not found" });
    }

    try {
      return await knowledgeAssetResponse(asset, "private, max-age=120");
    } catch {
      throw new HTTPException(404, { message: "Attachment not found" });
    }
  });

export default knowledge;
