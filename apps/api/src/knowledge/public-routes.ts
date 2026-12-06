import type { OpenAPIHono } from "@hono/zod-openapi";
import { and, eq, isNotNull } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { ApiEnvironment } from "../api-environment";
import db, { schema } from "../database";
import { createRoute, errorResponse, jsonResponse, z } from "../openapi";
import knowledgeAssetResponse from "./controllers/asset-response";
import { publicKnowledgeDocumentSchema } from "./response";

export function registerPublicKnowledgeRoutes(
  api: OpenAPIHono<ApiEnvironment>,
) {
  api.openapi(
    createRoute({
      method: "get",
      operationId: "getPublicKnowledgeDocument",
      path: "/knowledge-share/{token}",
      tags: ["Knowledge"],
      summary: "Read a shared knowledge document",
      description:
        "Read-only document view for a share link. Only documents with sharing enabled are returned.",
      security: [],
      request: { params: z.object({ token: z.string() }) },
      responses: {
        200: jsonResponse(
          "Shared knowledge document",
          publicKnowledgeDocumentSchema,
        ),
        404: errorResponse("Shared document not found"),
      },
    }),
    async (c) => {
      const { token } = c.req.valid("param");
      const [document] = await db
        .select({
          id: schema.knowledgeDocumentTable.id,
          title: schema.knowledgeDocumentTable.title,
          content: schema.knowledgeDocumentTable.content,
          tags: schema.knowledgeDocumentTable.tags,
          baseName: schema.knowledgeBaseTable.name,
          updatedAt: schema.knowledgeDocumentTable.updatedAt,
        })
        .from(schema.knowledgeDocumentTable)
        .innerJoin(
          schema.knowledgeBaseTable,
          eq(
            schema.knowledgeDocumentTable.baseId,
            schema.knowledgeBaseTable.id,
          ),
        )
        .where(eq(schema.knowledgeDocumentTable.shareToken, token))
        .limit(1);

      if (!document) {
        throw new HTTPException(404, { message: "Shared document not found" });
      }

      return c.json(document, 200);
    },
  );

  api.openapi(
    createRoute({
      method: "get",
      operationId: "getPublicKnowledgeAsset",
      path: "/knowledge-share/asset/{id}",
      tags: ["Knowledge"],
      summary: "Download an attachment from a shared document",
      security: [],
      request: { params: z.object({ id: z.string() }) },
      responses: {
        200: {
          description: "The attachment binary stream",
          content: { "*/*": { schema: { type: "string", format: "binary" } } },
        },
        404: errorResponse("Attachment not found or document is not shared"),
      },
    }),
    async (c) => {
      const { id } = c.req.valid("param");
      const [asset] = await db
        .select({
          objectKey: schema.knowledgeAssetTable.objectKey,
          mimeType: schema.knowledgeAssetTable.mimeType,
          filename: schema.knowledgeAssetTable.filename,
        })
        .from(schema.knowledgeAssetTable)
        .innerJoin(
          schema.knowledgeDocumentTable,
          eq(
            schema.knowledgeAssetTable.documentId,
            schema.knowledgeDocumentTable.id,
          ),
        )
        .where(
          and(
            eq(schema.knowledgeAssetTable.id, id),
            isNotNull(schema.knowledgeDocumentTable.shareToken),
          ),
        )
        .limit(1);

      if (!asset) {
        throw new HTTPException(404, { message: "Attachment not found" });
      }

      try {
        return await knowledgeAssetResponse(asset, "public, max-age=300");
      } catch {
        throw new HTTPException(404, { message: "Attachment not found" });
      }
    },
  );
}
